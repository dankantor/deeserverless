import { App } from './../lib/app.js';
const context = {};

describe('#App', () => {

  it('creates a new App and returns a resolved promise', async () => {
    const event = {
      "routeKey": "GET /page",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      }
    };
    let app = new App(event, context);
    await expectAsync(app).toBeResolved();
  });

  it('returns a status code of 200', async () => {
    const event = {
      "routeKey": "GET /html",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      }
    };
    let app = await new App(event, context);
    expect(app.statusCode).toEqual(200);
  });

  it('returns a 200 for dynamic route', async () => {
    const event = {
      "routeKey": "GET /users/{userId}",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      },
      "pathParameters": {
        "userId": "abc"
      }
    };
    let app = await new App(event, context);
    expect(app.statusCode).toEqual(200);
  });

  it('returns a status code of 404 when a file is not found', async () => {
    const event = {
      "routeKey": "GET /foo",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      }
    };
    let app = await new App(event, context);
    expect(app).toEqual({
      'statusCode': 404,
      'body': undefined,
      'headers': {'Content-Type': 'application/json'}
    });
  });

  it('returns a 500 and logs when a route file exists but its own import is missing', async () => {
    spyOn(console, 'error');
    const event = {
      "routeKey": "GET /brokenimport",
      "requestContext": {
        "http": {
          "method": "GET"
        }
      }
    };
    let app = await new App(event, context);
    expect(app.statusCode).toEqual(500);
    expect(console.error).toHaveBeenCalled();
  });

  it('returns a status code of 200 for a POST request', async () => {
    const event = {
      "routeKey": "POST /page",
      "requestContext": {
        "http": {
          "method": "POST"
        }
      }
    };
    let app = await new App(event, context);
    expect(app).toEqual({
      'statusCode': 200,
      'body': undefined,
      'headers': {'Content-Type': 'application/json'}
    });
  });

  it('rejects and logs when the file for an SQS event is not found', async () => {
    spyOn(console, 'error');
    const event = {
      "Records": [
        {
          "messageId": "059f36b4-87a3-44ab-83d2-661975830a7d",
          "body": "Test message.",
          "eventSource": "aws:sqs",
          "eventSourceARN": "arn:aws:sqs:us-east-2:123456789012:missing-queue",
          "awsRegion": "us-east-2"
        }
      ]
    };
    let app = new App(event, context);
    await expectAsync(app).toBeRejectedWith(jasmine.objectContaining({code: 'ERR_MODULE_NOT_FOUND'}));
    expect(console.error).toHaveBeenCalled();
  });

})
