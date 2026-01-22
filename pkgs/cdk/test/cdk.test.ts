import { App } from "aws-cdk-lib";
import { Template } from "aws-cdk-lib/assertions";
import { CdkStack } from "../lib/cdk-stack";

test("Auth stack provisions API Gateway, Lambda, Authorizer, and DynamoDB", () => {
  const app = new App();
  const stack = new CdkStack(app, "MyTestStack");
  const template = Template.fromStack(stack);

  template.resourceCountIs("AWS::ApiGateway::RestApi", 1);
  template.resourceCountIs("AWS::ApiGateway::Authorizer", 1);
  template.resourceCountIs("AWS::Lambda::Function", 5);
  template.resourceCountIs("AWS::DynamoDB::Table", 4);
});

test("User API methods are protected by custom authorizer", () => {
  const app = new App();
  const stack = new CdkStack(app, "MyTestStack");
  const template = Template.fromStack(stack);

  template.hasResourceProperties("AWS::ApiGateway::Method", {
    HttpMethod: "GET",
    AuthorizationType: "CUSTOM",
  });

  template.hasResourceProperties("AWS::ApiGateway::Method", {
    HttpMethod: "PATCH",
    AuthorizationType: "CUSTOM",
  });
});

test("Static hosting provisions S3 and CloudFront with 404 response", () => {
  const app = new App();
  const stack = new CdkStack(app, "MyTestStack");
  const template = Template.fromStack(stack);

  template.resourceCountIs("AWS::S3::Bucket", 1);
  template.resourceCountIs("AWS::CloudFront::Distribution", 1);

  template.hasResourceProperties("AWS::CloudFront::Distribution", {
    DistributionConfig: {
      DefaultRootObject: "index.html",
      CustomErrorResponses: [
        {
          ErrorCode: 404,
          ResponseCode: 404,
          ResponsePagePath: "/404.html",
        },
      ],
    },
  });
});

test("Static hosting enforces HTTPS via CloudFront viewer policy", () => {
  const app = new App();
  const stack = new CdkStack(app, "MyTestStack");
  const template = Template.fromStack(stack);

  template.hasResourceProperties("AWS::CloudFront::Distribution", {
    DistributionConfig: {
      DefaultCacheBehavior: {
        ViewerProtocolPolicy: "redirect-to-https",
      },
    },
  });
});
