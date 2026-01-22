import {
  CfnOutput,
  Duration,
  RemovalPolicy,
  Stack,
  type StackProps,
} from "aws-cdk-lib";
import * as apigateway from "aws-cdk-lib/aws-apigateway";
import * as cloudfront from "aws-cdk-lib/aws-cloudfront";
import * as origins from "aws-cdk-lib/aws-cloudfront-origins";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as s3 from "aws-cdk-lib/aws-s3";
import { Construct } from "constructs";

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

    // DynamoDBテーブルの作成(Usersテーブル)
    const usersTable = new dynamodb.Table(this, "UsersTable", {
      partitionKey: { name: "userId", type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: RemovalPolicy.DESTROY,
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

    // Lambda Authorizersと関数の作成
    const authLambda = new lambda.Function(this, "AuthLambda", {
      runtime: lambda.Runtime.NODEJS_24_X,
      handler: "index.handler",
      code: lambda.Code.fromInline(
        'exports.handler = async () => ({ statusCode: 200, body: \"\" });',
      ),
      timeout: Duration.seconds(10),
      environment: {
        USERS_TABLE: usersTable.tableName,
        SESSIONS_TABLE: sessionsTable.tableName,
        REFRESH_TOKENS_TABLE: refreshTokensTable.tableName,
      },
    });

    // トークンリフレッシュ用のLambda関数
    const refreshLambda = new lambda.Function(this, "RefreshLambda", {
      runtime: lambda.Runtime.NODEJS_24_X,
      handler: "index.handler",
      code: lambda.Code.fromInline(
        'exports.handler = async () => ({ statusCode: 200, body: \"\" });',
      ),
      timeout: Duration.seconds(10),
      environment: {
        REFRESH_TOKENS_TABLE: refreshTokensTable.tableName,
      },
    });

    // ユーザー情報取得・更新用のLambda関数
    const userLambda = new lambda.Function(this, "UserLambda", {
      runtime: lambda.Runtime.NODEJS_24_X,
      handler: "index.handler",
      code: lambda.Code.fromInline(
        'exports.handler = async () => ({ statusCode: 200, body: \"\" });',
      ),
      timeout: Duration.seconds(10),
      environment: {
        USERS_TABLE: usersTable.tableName,
        CSRF_TOKENS_TABLE: csrfTokensTable.tableName,
      },
    });

    // API Gateway用のオーソライザーLambda関数
    const authorizerLambda = new lambda.Function(this, "AuthorizerLambda", {
      runtime: lambda.Runtime.NODEJS_24_X,
      handler: "index.handler",
      code: lambda.Code.fromInline(
        'exports.handler = async () => ({ principalId: \"user\", policyDocument: { Version: \"2012-10-17\", Statement: [] } });',
      ),
      timeout: Duration.seconds(5),
      environment: {
        REFRESH_TOKENS_TABLE: refreshTokensTable.tableName,
      },
    });

    // Lambda関数にDynamoDBテーブルへのアクセス権限を付与
    usersTable.grantReadWriteData(authLambda);
    sessionsTable.grantReadWriteData(authLambda);
    refreshTokensTable.grantReadWriteData(authLambda);
    refreshTokensTable.grantReadWriteData(refreshLambda);
    usersTable.grantReadWriteData(userLambda);
    csrfTokensTable.grantReadWriteData(userLambda);
    refreshTokensTable.grantReadData(authorizerLambda);

    // API Gatewayの作成
    const api = new apigateway.RestApi(this, "AuthApi", {
      restApiName: "serverless-auth-api",
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
      },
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
      .addResource("refresh")
      .addMethod("POST", new apigateway.LambdaIntegration(refreshLambda));
    authResource
      .addResource("logout")
      .addMethod("POST", new apigateway.LambdaIntegration(authLambda));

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

    // フロントエンド用のS3バケットの作成
    const siteBucket = new s3.Bucket(this, "FrontendBucket", {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      removalPolicy: RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    // CloudFrontディストリビューションの作成
    const distribution = new cloudfront.Distribution(
      this,
      "FrontendDistribution",
      {
        defaultRootObject: "index.html",
        defaultBehavior: {
          origin: origins.S3BucketOrigin.withOriginAccessControl(siteBucket),
          viewerProtocolPolicy:
            cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        },
        errorResponses: [
          {
            httpStatus: 404,
            responseHttpStatus: 404,
            responsePagePath: "/404.html",
            ttl: Duration.minutes(5),
          },
        ],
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
