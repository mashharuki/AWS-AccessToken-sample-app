import {
  CfnOutput,
  CfnParameter,
  Duration,
  RemovalPolicy,
  Stack,
  type StackProps,
} from "aws-cdk-lib";
import * as apigateway from "aws-cdk-lib/aws-apigateway";
import * as cloudfront from "aws-cdk-lib/aws-cloudfront";
import * as origins from "aws-cdk-lib/aws-cloudfront-origins";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import * as iam from "aws-cdk-lib/aws-iam";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as s3 from "aws-cdk-lib/aws-s3";
import * as s3deploy from "aws-cdk-lib/aws-s3-deployment";
import type { Construct } from "constructs";
import * as dotenv from "dotenv";
import { execSync } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";

dotenv.config();

/**
 * CDKスタックファイル
 */
export class CdkStack extends Stack {
  /**
   * コンストラクター
   * @param scope
   * @param id
   * @param props
   */
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    // フロントエンド用のS3バケットの作成
    const siteBucket = new s3.Bucket(this, "FrontendBucket", {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      removalPolicy: RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    const siteOrigin =
      origins.S3BucketOrigin.withOriginAccessControl(siteBucket);

    // CloudFrontディストリビューションの作成
    const distribution = new cloudfront.Distribution(
      this,
      "FrontendDistribution",
      {
        defaultRootObject: "index.html",
        defaultBehavior: {
          origin: siteOrigin,
          viewerProtocolPolicy:
            cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          cachePolicy: cloudfront.CachePolicy.CACHING_DISABLED,
        },
        additionalBehaviors: {
          "/assets/*": {
            origin: siteOrigin,
            viewerProtocolPolicy:
              cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
            cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
          },
        },
        errorResponses: [
          {
            httpStatus: 403,
            responseHttpStatus: 200,
            responsePagePath: "/index.html",
            ttl: Duration.minutes(5),
          },
          {
            httpStatus: 404,
            responseHttpStatus: 200,
            responsePagePath: "/index.html",
            ttl: Duration.minutes(5),
          },
        ],
      },
    );

    const frontendOrigin = `https://${distribution.distributionDomainName}`;
    const corsOrigins = [frontendOrigin, "http://localhost:5173"];

    const envJwtSecret = process.env.JWT_SECRET;
    const jwtSecret =
      envJwtSecret && envJwtSecret.length >= 32
        ? { valueAsString: envJwtSecret }
        : new CfnParameter(this, "JwtSecret", {
            type: "String",
            minLength: 32,
            noEcho: true,
            description:
              "JWT署名用シークレット（32文字以上）。未設定時はパラメータを使用",
          });

    siteBucket.addToResourcePolicy(
      new iam.PolicyStatement({
        actions: ["s3:GetObject"],
        resources: [siteBucket.arnForObjects("*")],
        principals: [new iam.ServicePrincipal("cloudfront.amazonaws.com")],
        conditions: {
          StringEquals: {
            "AWS:SourceArn": `arn:aws:cloudfront::${this.account}:distribution/${distribution.distributionId}`,
          },
        },
      }),
    );

    // アセット（/assets）を長期キャッシュ
    new s3deploy.BucketDeployment(this, "DeployFrontendAssets", {
      sources: [
        s3deploy.Source.asset(
          path.join(__dirname, "../../frontend/dist/assets"),
        ),
      ],
      destinationBucket: siteBucket,
      destinationKeyPrefix: "assets",
      distribution,
      distributionPaths: ["/assets/*"],
      cacheControl: [
        s3deploy.CacheControl.setPublic(),
        s3deploy.CacheControl.maxAge(Duration.days(30)),
      ],
    });

    // HTMLやルート直下は短期キャッシュ
    new s3deploy.BucketDeployment(this, "DeployFrontend", {
      sources: [
        s3deploy.Source.asset(path.join(__dirname, "../../frontend/dist"), {
          exclude: ["assets/**"],
        }),
      ],
      destinationBucket: siteBucket,
      distribution,
      distributionPaths: ["/*"],
      cacheControl: [
        s3deploy.CacheControl.setPublic(),
        s3deploy.CacheControl.maxAge(Duration.minutes(5)),
        s3deploy.CacheControl.mustRevalidate(),
      ],
    });

    // DynamoDBテーブルの作成(Usersテーブル)
    const usersTable = new dynamodb.Table(this, "UsersTable", {
      partitionKey: { name: "userId", type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    usersTable.addGlobalSecondaryIndex({
      indexName: "username-index",
      partitionKey: {
        name: "username",
        type: dynamodb.AttributeType.STRING,
      },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    // セッション、リフレッシュトークン、CSRFトークン用のテーブルを追加
    const sessionsTable = new dynamodb.Table(this, "SessionsTable", {
      // パーティションキーとソートキーの設定
      partitionKey: { name: "sessionId", type: dynamodb.AttributeType.STRING },
      sortKey: { name: "userId", type: dynamodb.AttributeType.STRING },
      timeToLiveAttribute: "expiresAt",
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    // リフレッシュトークン用テーブルの作成
    const refreshTokensTable = new dynamodb.Table(this, "RefreshTokensTable", {
      // パーティションキーとソートキーの設定
      partitionKey: { name: "tokenId", type: dynamodb.AttributeType.STRING },
      sortKey: { name: "userId", type: dynamodb.AttributeType.STRING },
      timeToLiveAttribute: "expiresAt",
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    // CSRFトークン用テーブルの作成
    const csrfTokensTable = new dynamodb.Table(this, "CsrfTokensTable", {
      // パーティションキーとソートキーの設定
      partitionKey: {
        name: "csrfTokenId",
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: { name: "sessionId", type: dynamodb.AttributeType.STRING },
      timeToLiveAttribute: "expiresAt",
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    // Lambda関数のコードをesbuildで事前にバンドル
    const backendDir = path.join(__dirname, "../../backend");

    // デプロイ前にesbuildでバンドル
    try {
      execSync("pnpm build:lambda", {
        cwd: backendDir,
        stdio: "inherit",
      });
    } catch (error) {
      throw new Error(`Failed to build Lambda functions: ${error}`);
    }

    const backendLambdaCode = lambda.Code.fromAsset(
      path.join(__dirname, "../../backend"),
      {
        bundling: {
          image: lambda.Runtime.NODEJS_24_X.bundlingImage,
          local: {
            tryBundle(outputDir: string) {
              try {
                // package.jsonとdistディレクトリをコピー
                fs.mkdirSync(outputDir, { recursive: true });

                // package.jsonを読み込んで"type": "module"を削除
                const packageJson = JSON.parse(
                  fs.readFileSync(
                    path.join(__dirname, "../../backend/package.json"),
                    "utf8",
                  ),
                );
                delete packageJson.type; // CommonJS形式として扱うため削除
                delete packageJson.devDependencies; // 不要な依存関係を削除
                delete packageJson.scripts; // スクリプトは不要

                fs.writeFileSync(
                  path.join(outputDir, "package.json"),
                  JSON.stringify(packageJson, null, 2),
                );

                fs.cpSync(
                  path.join(__dirname, "../../backend/dist"),
                  path.join(outputDir, "dist"),
                  { recursive: true },
                );

                // AWS SDKの依存関係のみインストール（他はバンドル済み）
                execSync(
                  "npm install --omit=dev --legacy-peer-deps @aws-sdk/client-dynamodb @aws-sdk/lib-dynamodb",
                  {
                    cwd: outputDir,
                    stdio: "inherit",
                  },
                );
                return true;
              } catch (error) {
                console.error("Local bundling failed:", error);
                return false;
              }
            },
          },
          command: [
            "bash",
            "-c",
            [
              "mkdir -p /asset-output",
              'node -e "const pkg=require(\'./package.json\'); delete pkg.type; delete pkg.devDependencies; delete pkg.scripts; require(\'fs\').writeFileSync(\'/asset-output/package.json\', JSON.stringify(pkg, null, 2));"',
              "cp -R dist /asset-output/",
              "cd /asset-output",
              "npm install --omit=dev --legacy-peer-deps @aws-sdk/client-dynamodb @aws-sdk/lib-dynamodb",
            ].join(" && "),
          ],
        },
      },
    );

    // Lambda Authorizersと関数の作成
    const authLambda = new lambda.Function(this, "AuthLambda", {
      runtime: lambda.Runtime.NODEJS_24_X,
      handler: "dist/lambda.handler",
      code: backendLambdaCode,
      timeout: Duration.seconds(10),
      environment: {
        USERS_TABLE: usersTable.tableName,
        SESSIONS_TABLE: sessionsTable.tableName,
        REFRESH_TOKENS_TABLE: refreshTokensTable.tableName,
        CSRF_TOKENS_TABLE: csrfTokensTable.tableName,
        CORS_ORIGINS: corsOrigins.join(","),
        JWT_SECRET: jwtSecret.valueAsString,
      },
    });

    // トークンリフレッシュ用のLambda関数
    const refreshLambda = new lambda.Function(this, "RefreshLambda", {
      runtime: lambda.Runtime.NODEJS_24_X,
      handler: "dist/lambda.handler",
      code: backendLambdaCode,
      timeout: Duration.seconds(10),
      environment: {
        USERS_TABLE: usersTable.tableName,
        SESSIONS_TABLE: sessionsTable.tableName,
        REFRESH_TOKENS_TABLE: refreshTokensTable.tableName,
        CSRF_TOKENS_TABLE: csrfTokensTable.tableName,
        CORS_ORIGINS: corsOrigins.join(","),
        JWT_SECRET: jwtSecret.valueAsString,
      },
    });

    // ユーザー情報取得・更新用のLambda関数
    const userLambda = new lambda.Function(this, "UserLambda", {
      runtime: lambda.Runtime.NODEJS_24_X,
      handler: "dist/lambda.handler",
      code: backendLambdaCode,
      timeout: Duration.seconds(10),
      environment: {
        USERS_TABLE: usersTable.tableName,
        CSRF_TOKENS_TABLE: csrfTokensTable.tableName,
        CORS_ORIGINS: corsOrigins.join(","),
        JWT_SECRET: jwtSecret.valueAsString,
      },
    });

    // API Gateway用のオーソライザーLambda関数
    const authorizerLambda = new lambda.Function(this, "AuthorizerLambda", {
      runtime: lambda.Runtime.NODEJS_24_X,
      handler: "dist/authorizer.handler",
      code: backendLambdaCode,
      timeout: Duration.seconds(5),
      environment: {
        USERS_TABLE: usersTable.tableName,
        SESSIONS_TABLE: sessionsTable.tableName,
        REFRESH_TOKENS_TABLE: refreshTokensTable.tableName,
        CSRF_TOKENS_TABLE: csrfTokensTable.tableName,
        JWT_SECRET: jwtSecret.valueAsString,
      },
    });

    // Lambda関数にDynamoDBテーブルへのアクセス権限を付与
    usersTable.grantReadWriteData(authLambda);
    sessionsTable.grantReadWriteData(authLambda);
    refreshTokensTable.grantReadWriteData(authLambda);
    csrfTokensTable.grantReadWriteData(authLambda);
    refreshTokensTable.grantReadWriteData(refreshLambda);
    usersTable.grantReadWriteData(userLambda);
    csrfTokensTable.grantReadWriteData(userLambda);
    refreshTokensTable.grantReadData(authorizerLambda);

    // API Gatewayの作成
    const api = new apigateway.RestApi(this, "AuthApi", {
      restApiName: "serverless-auth-api",
      defaultCorsPreflightOptions: {
        allowOrigins: corsOrigins,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: [
          "Content-Type",
          "Authorization",
          "X-Requested-With",
          "X-Csrf-Token",
        ],
        allowCredentials: true,
      },
    });

    const corsResponseHeaders = {
      "Access-Control-Allow-Origin": "method.request.header.Origin",
      "Access-Control-Allow-Credentials": "'true'",
      "Access-Control-Allow-Headers":
        "'Content-Type,Authorization,X-Requested-With,X-Csrf-Token'",
      "Access-Control-Allow-Methods": "'GET,POST,PATCH,OPTIONS'",
      Vary: "'Origin'",
    };

    api.addGatewayResponse("Default4xx", {
      type: apigateway.ResponseType.DEFAULT_4XX,
      responseHeaders: corsResponseHeaders,
    });

    api.addGatewayResponse("Default5xx", {
      type: apigateway.ResponseType.DEFAULT_5XX,
      responseHeaders: corsResponseHeaders,
    });

    // カスタムオーソライザーの作成
    const authorizer = new apigateway.TokenAuthorizer(this, "ApiAuthorizer", {
      handler: authorizerLambda,
    });

    // APIリソースとメソッドの定義
    const authResource = api.root.addResource("auth");
    authResource
      .addResource("login")
      .addMethod("POST", new apigateway.LambdaIntegration(authLambda));
    authResource
      .addResource("signup")
      .addMethod("POST", new apigateway.LambdaIntegration(authLambda));
    authResource
      .addResource("refresh")
      .addMethod("POST", new apigateway.LambdaIntegration(refreshLambda));
    authResource
      .addResource("logout")
      .addMethod("POST", new apigateway.LambdaIntegration(authLambda));

    // 保護リソース（/api/protected）
    const apiResource = api.root.addResource("api");
    apiResource
      .addResource("protected")
      .addMethod("GET", new apigateway.LambdaIntegration(authLambda));

    // ユーザー情報取得・更新用のリソースとメソッド
    const usersResource = api.root.addResource("users");
    const meResource = usersResource.addResource("me");
    // GETおよびPATCHメソッドにオーソライザーを適用
    meResource.addMethod("GET", new apigateway.LambdaIntegration(userLambda), {
      authorizationType: apigateway.AuthorizationType.CUSTOM,
      authorizer,
    });
    meResource.addMethod(
      "PATCH",
      new apigateway.LambdaIntegration(userLambda),
      {
        authorizationType: apigateway.AuthorizationType.CUSTOM,
        authorizer,
      },
    );

    // ====================================================================================
    // CDKスタックの出力設定
    // ====================================================================================

    new CfnOutput(this, "ApiGatewayUrl", {
      value: api.url,
    });

    new CfnOutput(this, "CloudFrontUrl", {
      value: `https://${distribution.distributionDomainName}`,
    });

    new CfnOutput(this, "FrontendBucketName", {
      value: siteBucket.bucketName,
    });
  }
}
