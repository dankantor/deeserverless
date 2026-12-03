import {Request} from './../lib/request.js';
import {ValidationError} from './../lib/error.js';

describe('#Request', () => {

  it('creates a new API Gateway Request', async () => {
    const event = {
      "routeKey": "GET /page",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      }
    };
    let request = new Request(event);
    expect(request.type).toEqual('aws:apigateway');
  });

  it('creates a new API Gateway Request for $default', async () => {
    const event = {
      "routeKey": "$default",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      }
    };
    let request = new Request(event);
    expect(request.type).toEqual('aws:apigateway');
  });

  it('sets API Gateway Request file correctly', async () => {
    const event = {
      "routeKey": "GET /page",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      }
    };
    let request = new Request(event);
    expect(request.file).toEqual('apigateway/page');
  });

  it('sets API Gateway Request file correctly for $default', async () => {
    const event = {
      "routeKey": "$default",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      }
    };
    let request = new Request(event);
    expect(request.file).toEqual('$default');
  });

  it('sets API Gateway Request file correctly for proxy', async () => {
    const event = {
      "routeKey": "GET /api/{proxy+}",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      },
      pathParameters: {
        "proxy": "foo"
      }
    };
    let request = new Request(event);
    expect(request.file).toEqual('apigateway/api_foo');
  });

  it('sets API Gateway Request file correctly when there is a file extension', async () => {
    const event = {
      "routeKey": "GET /page.json",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      }
    };
    let request = new Request(event);
    expect(request.file).toEqual('apigateway/page');
  });

  it('does not strip a file extension from the route that is not an acceptable file extension', async () => {
    const event = {
      "routeKey": "GET /page.badextension",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      }
    };
    let request = new Request(event);
    expect(request.file).toEqual('apigateway/page.badextension');
  });

  it('does not mangle a dotted route segment that is not a file extension', async () => {
    const event = {
      "routeKey": "GET /v1.2/thing",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      }
    };
    let request = new Request(event);
    expect(request.apiGatewayRouteKey).toEqual('v1.2_thing');
    expect(request.file).toEqual('apigateway/v1.2_thing');
  });

  it('does not throw from the public routeKey getters for $default', async () => {
    const event = {
      "routeKey": "$default",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      }
    };
    let request = new Request(event);
    expect(request.apiGatewayRouteKey).toEqual('$default');
    expect(request.apiGatewayRouteKeyNoMethod).toEqual('$default');
  });

  it('gets apiGatewayRouteKey correctly from the provided request', async () => {
    const event = {
      "routeKey": "GET /user/{userid}",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      },
      "pathParameters": {
        "userid": "1"
      }
    };
    let request = new Request(event);
    expect(request.apiGatewayRouteKey).toEqual('user_userid');
  });

  it('gets apiGatewayRouteKeyNoMethod correctly from the provided request', async () => {
    const event = {
      "routeKey": "GET /user/{userid}",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      },
      "pathParameters": {
        "userid": "1"
      }
    };
    let request = new Request(event);
    expect(request.apiGatewayRouteKeyNoMethod).toEqual('/user/{userid}');
  });

  it('gets API Gateway Request method correctly', async () => {
    const event = {
      "routeKey": "GET /page",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      }
    };
    let request = new Request(event);
    expect(request.method).toEqual('GET');
  });

  it('gets API Gateway Request stage correctly', async () => {
    const event = {
      "routeKey": "GET /page",
      "requestContext": {
        "http": {
          "method": "GET"
        },
        "stage": "dev"
      }
    };
    let request = new Request(event);
    expect(request.stage).toEqual('dev');
  });

  it('sets API Gateway Request rawPathNoStage correctly', async () => {
    const event = {
      "rawPath": "/dev/page",
      "routeKey": "GET /page",
      "requestContext": {
        "http": {
          "method": "GET"
        },
        "stage": "dev"
      }
    };
    let request = new Request(event);
    expect(request.rawPathNoStage).toEqual('/page');
  });

  it('sets API Gateway Request rawPathNoStage correctly when using $default', async () => {
    const event = {
      "rawPath": "/dev/page",
      "routeKey": "$default",
      "requestContext": {
        "http": {
          "method": "GET"
        },
        "stage": "dev"
      }
    };
    let request = new Request(event);
    expect(request.rawPathNoStage).toEqual('/page');
  });

  it('sets rawPathNoStage to / for the stage root path', async () => {
    const event = {
      "rawPath": "/dev",
      "routeKey": "GET /",
      "requestContext": {
        "http": {
          "method": "GET"
        },
        "stage": "dev"
      }
    };
    let request = new Request(event);
    expect(request.rawPathNoStage).toEqual('/');
  });

  it('does not rewrite a mid-path segment that matches the stage name', async () => {
    const event = {
      "rawPath": "/page/dev/thing",
      "routeKey": "GET /page/dev/thing",
      "requestContext": {
        "http": {
          "method": "GET"
        },
        "stage": "dev"
      }
    };
    let request = new Request(event);
    expect(request.rawPathNoStage).toEqual('/page/dev/thing');
  });

  it('only strips the leading stage prefix when the stage repeats later in the path', async () => {
    const event = {
      "rawPath": "/dev/page/dev/thing",
      "routeKey": "GET /page/dev/thing",
      "requestContext": {
        "http": {
          "method": "GET"
        },
        "stage": "dev"
      }
    };
    let request = new Request(event);
    expect(request.rawPathNoStage).toEqual('/page/dev/thing');
  });

  it('sets API Gateway Request queryStringParameters correctly', async () => {
    const event = {
      "routeKey": "GET /page?foo=bar",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      },
      "queryStringParameters": {
        "foo": "bar"
      }
    };
    let request = new Request(event);
    expect(request.queryStringParameters).toEqual({ foo: 'bar' });
  });

  it('sets API Gateway Request pathParameters correctly', async () => {
    const event = {
      "routeKey": "GET /page/{foo}",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      },
      "pathParameters": {
        "foo": "bar"
      }
    };
    let request = new Request(event);
    expect(request.pathParameters).toEqual({ foo: 'bar' });
  });

  it('sets API Gateway Request pathParameters correctly when last path has file extension with top level path param', async () => {
    const event = {
      "routeKey": "GET /{foo}",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      },
      "pathParameters": {
        "foo": "bar.json"
      }
    };
    let request = new Request(event);
    expect(request.pathParameters).toEqual({ foo: 'bar' });
  });

  it('sets API Gateway Request pathParameters correctly when last path has file extension with top level path param that is not an acceptable file extension', async () => {
    const event = {
      "routeKey": "GET /{foo}",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      },
      "pathParameters": {
        "foo": "bar.test"
      }
    };
    let request = new Request(event);
    expect(request.pathParameters).toEqual({ foo: 'bar.test' });
  });

  it('sets API Gateway Request pathParameters correctly when last path has file extension', async () => {
    const event = {
      "routeKey": "GET /page/{foo}",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      },
      "pathParameters": {
        "foo": "bar.json"
      }
    };
    let request = new Request(event);
    expect(request.pathParameters).toEqual({ foo: 'bar' });
  });

  it('sets API Gateway Request pathParameters correctly when last path has file extension that is not an acceptable file extension', async () => {
    const event = {
      "routeKey": "GET /page/{foo}",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      },
      "pathParameters": {
        "foo": "bar.badextension"
      }
    };
    let request = new Request(event);
    expect(request.pathParameters).toEqual({ foo: 'bar.badextension' });
  });

  it('strips only the final extension from a multi-dot path parameter', async () => {
    const event = {
      "routeKey": "GET /page/{foo}",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      },
      "pathParameters": {
        "foo": "my.file.json"
      }
    };
    let request = new Request(event);
    expect(request.pathParameters).toEqual({ foo: 'my.file' });
  });

  it('strips only the final extension from an archive-style path parameter', async () => {
    const event = {
      "routeKey": "GET /page/{foo}",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      },
      "pathParameters": {
        "foo": "archive.tar.gz"
      }
    };
    let request = new Request(event);
    expect(request.pathParameters).toEqual({ foo: 'archive.tar' });
  });

  it('sets API Gateway Request cookies correctly', async () => {
    const event = {
      "routeKey": "GET /page",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      },
      "cookies": [
        "foo=bar"
      ]
    };
    let request = new Request(event);
    expect(request.cookies).toEqual({ foo: 'bar' });
  });

  it('sets API Gateway Request cookies correctly when values contain =', async () => {
    const event = {
      "routeKey": "GET /page",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      },
      "cookies": [
        "session=abc==",
        "jwt=header.payload.signature=="
      ]
    };
    let request = new Request(event);
    expect(request.cookies).toEqual({
      session: 'abc==',
      jwt: 'header.payload.signature=='
    });
  });

  it('sets API Gateway Request headers correctly', async () => {
    const event = {
      "routeKey": "GET /page",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      },
      "headers": {
        "Content-Type": "application/json"
      }
    };
    let request = new Request(event);
    expect(request.headers).toEqual({ 'content-type': 'application/json' });
  });

  it('checks for API Gateway Request valid csrf correctly', async () => {
    const event = {
      "routeKey": "GET /page",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      },
      "headers": {
        "x-csrf": "foo"
      },
      "cookies": [
        "csrf=foo"
      ]
    };
    let request = new Request(event);
    expect(request.isValidCsrf).toEqual(true);
  });

  it('rejects API Gateway Request invalid csrf correctly', async () => {
    const event = {
      "routeKey": "GET /page",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      },
      "headers": {
        "x-csrf": "foo"
      },
      "cookies": [
        "csrf=bar"
      ]
    };
    let request = new Request(event);
    expect(request.isValidCsrf).toEqual(false);
  });

  it('sets API Gateway Request body correctly', async () => {
    const event = {
      "routeKey": "GET /page",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      },
      "body": "foo"
    };
    let request = new Request(event);
    expect(request.body).toEqual('foo');
  });

  it('sets API Gateway Request body application/json correctly', async () => {
    const event = {
      "routeKey": "GET /page",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      },
      "headers": {
        "Content-Type": "application/json"
      },
      "body": '{"foo": "bar"}'
    };
    let request = new Request(event);
    expect(request.body).toEqual({ foo: 'bar' });
  });

  it('sets API Gateway Request body application/json correctly when content type has a charset parameter', async () => {
    const event = {
      "routeKey": "GET /page",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      },
      "headers": {
        "Content-Type": "application/json; charset=utf-8"
      },
      "body": '{"foo": "bar"}'
    };
    let request = new Request(event);
    expect(request.body).toEqual({ foo: 'bar' });
  });

  it('sets API Gateway Request body application/json correctly when content type casing differs', async () => {
    const event = {
      "routeKey": "GET /page",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      },
      "headers": {
        "Content-Type": "Application/JSON"
      },
      "body": '{"foo": "bar"}'
    };
    let request = new Request(event);
    expect(request.body).toEqual({ foo: 'bar' });
  });

  it('throws a ValidationError when application/json body is malformed', async () => {
    const event = {
      "routeKey": "GET /page",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      },
      "headers": {
        "Content-Type": "application/json"
      },
      "body": '{"foo": "bar"'
    };
    let request = new Request(event);
    expect(() => request.body).toThrowError(ValidationError, 'Malformed JSON body');
  });

  it('sets API Gateway fileExtension properly', async () => {
    const event = {
      "routeKey": "GET /page/foo.json",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      },
      "rawPath": "/page/foo.json"
    };
    let request = new Request(event);
    expect(request.fileExtension).toEqual('json');
  });

  it('sets API Gateway fileExtension properly when there is a file extension that is not an acceptable file extension', async () => {
    const event = {
      "routeKey": "GET /page/foo.badextension",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      },
      "rawPath": "/page/foo.badextension"
    };
    let request = new Request(event);
    expect(request.fileExtension).toBeUndefined();
  });

  it('sets API Gateway empty fileExtension to undefined', async () => {
    const event = {
      "routeKey": "GET /page/foo",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      },
      "rawPath": "/page/foo"
    };
    let request = new Request(event);
    expect(request.fileExtension).toBeUndefined();
  });

  it('creates a new Cloudwatch scheduled event Request', async () => {
    const event = {
      "source": "aws.events",
      "cronFileName": "my-scheduled-rule"
    };
    let request = new Request(event);
    expect(request.type).toEqual('aws:cloudwatch:events');
  });

  it('reads the capitalized EventSource for SNS-shaped records and refuses to route them as API Gateway', async () => {
    const event = {
      "Records": [
        {
          "EventSource": "aws:sns",
          "EventVersion": "1.0",
          "Sns": {
            "Message": "hello"
          }
        }
      ]
    };
    let request = new Request(event);
    expect(request.type).toEqual('aws:sns');
    expect(() => request.file).toThrowError(/Unsupported event type aws:sns/);
  });

  it('classifies an empty Records array as aws:unknown instead of API Gateway', async () => {
    const event = {
      "Records": []
    };
    let request = new Request(event);
    expect(request.type).toEqual('aws:unknown');
    expect(() => request.file).toThrowError(/Unsupported event type aws:unknown/);
  });

  it('sets Cloudwatch scheduled event file correctly', async () => {
    const event = {
      "source": "aws.events",
      "cronFileName": "my-scheduled-rule"
    };
    let request = new Request(event);
    expect(request.file).toEqual('crons/my-scheduled-rule');
  });

  it('creates a new DynamoDB event Request', async () => {
    const event = {
      "Records": [
        {
          "eventID": "c4ca4238a0b923820dcc509a6f75849b",
          "eventName": "INSERT",
          "eventVersion": "1.1",
          "eventSource": "aws:dynamodb",
          "awsRegion": "us-east-1",
          "dynamodb": {
            "Keys": {
              "Id": {
                "N": "101"
              }
            },
            "NewImage": {
              "Message": {
                "S": "New item!"
              },
              "Id": {
                "N": "101"
              }
            },
            "ApproximateCreationDateTime": 1428537600,
            "SequenceNumber": "4421584500000000017450439091",
            "SizeBytes": 26,
            "StreamViewType": "NEW_AND_OLD_IMAGES"
          },
          "eventSourceARN": "arn:aws:dynamodb:us-east-1:123456789012:table/example-table/stream/2015-06-27T00:48:05.899"
        }
      ]
    };

    let request = new Request(event);
    expect(request.type).toEqual('aws:dynamodb');
  });

  it('sets DynamoDB event file correctly', async () => {
    const event = {
      "Records": [
        {
          "eventID": "c4ca4238a0b923820dcc509a6f75849b",
          "eventName": "INSERT",
          "eventVersion": "1.1",
          "eventSource": "aws:dynamodb",
          "awsRegion": "us-east-1",
          "dynamodb": {
            "Keys": {
              "Id": {
                "N": "101"
              }
            },
            "NewImage": {
              "Message": {
                "S": "New item!"
              },
              "Id": {
                "N": "101"
              }
            },
            "ApproximateCreationDateTime": 1428537600,
            "SequenceNumber": "4421584500000000017450439091",
            "SizeBytes": 26,
            "StreamViewType": "NEW_AND_OLD_IMAGES"
          },
          "eventSourceARN": "arn:aws:dynamodb:us-east-1:123456789012:table/example-table/stream/2015-06-27T00:48:05.899"
        }
      ]
    };

    let request = new Request(event);
    expect(request.file).toEqual('streams/example-table');
  });

  it('creates a new SQS event Request', async () => {
    const event = {
      "Records": [
        {
          "messageId": "059f36b4-87a3-44ab-83d2-661975830a7d",
          "receiptHandle": "AQEBwJnKyrHigUMZj6rYigCgxlaS3SLy0a...",
          "body": "Test message.",
          "attributes": {
            "ApproximateReceiveCount": "1",
            "SentTimestamp": "1545082649183",
            "SenderId": "AIDAIENQZJOLO23YVJ4VO",
            "ApproximateFirstReceiveTimestamp": "1545082649185"
          },
          "messageAttributes": {},
          "md5OfBody": "e4e68fb7bd0e697a0ae8f1bb342846b3",
          "eventSource": "aws:sqs",
          "eventSourceARN": "arn:aws:sqs:us-east-2:123456789012:My-Queue",
          "awsRegion": "us-east-2"
        }
      ]
    };

    let request = new Request(event);
    expect(request.type).toEqual('aws:sqs');
  });

  it('sets SQS event file correctly', async () => {
    const event = {
      "Records": [
        {
          "messageId": "059f36b4-87a3-44ab-83d2-661975830a7d",
          "body": "Test message.",
          "eventSource": "aws:sqs",
          "eventSourceARN": "arn:aws:sqs:us-east-2:123456789012:My-Queue",
          "awsRegion": "us-east-2"
        }
      ]
    };

    let request = new Request(event);
    expect(request.file).toEqual('sqs/my-queue');
  });

  it('strips the .fifo suffix from the SQS event file', async () => {
    const event = {
      "Records": [
        {
          "messageId": "11d6ee51-4cc7-4302-9e22-7cd8afdaadf5",
          "body": "Test message.",
          "eventSource": "aws:sqs",
          "eventSourceARN": "arn:aws:sqs:us-east-2:123456789012:orders.fifo",
          "awsRegion": "us-east-2"
        }
      ]
    };

    let request = new Request(event);
    expect(request.file).toEqual('sqs/orders');
  });

  it('creates a new Cognito event Request', async () => {
    const event = {
      "version": "1",
      "region": "us-east-1",
      "userPoolId": "abcd",
      "callerContext": {
          "awsSdkVersion": "aws-sdk-unknown-unknown",
          "clientId": "abcd"
      },
      "triggerSource": "PreSignUp_SignUp",
      "request": {
          "userAttributes": {
              "email": "abcd"
          },
          "validationData": null
      },
      "response": {
          "autoConfirmUser": false,
          "autoVerifyEmail": false,
          "autoVerifyPhone": false
      }
    }
    let request = new Request(event);
    expect(request.type).toEqual('aws:cognito');
  });

  it('sets Cloudwatch scheduled event file correctly', async () => {
    const event = {
      "version": "1",
      "region": "us-east-1",
      "userPoolId": "abcd",
      "callerContext": {
          "awsSdkVersion": "aws-sdk-unknown-unknown",
          "clientId": "abcd"
      },
      "triggerSource": "PreSignUp_SignUp",
      "request": {
          "userAttributes": {
              "email": "abcd"
          },
          "validationData": null
      },
      "response": {
          "autoConfirmUser": false,
          "autoVerifyEmail": false,
          "autoVerifyPhone": false
      }
    }
    let request = new Request(event);
    expect(request.file).toEqual('cognito/presignup_signup');
  });

})
