import {SQS} from '../lib/sqs.js';
import {Request} from './../lib/request.js';
import {Response} from './../lib/response.js';

describe('#SQS', () => {

  const createEvent = (queueName = 'my-queue') => {
    return {
      "Records": ['a', 'b', 'c'].map((id) => {
        return {
          "messageId": `message-${id}`,
          "receiptHandle": "AQEBwJnKyrHigUMZj6rYigCgxlaS3SLy0a...",
          "body": `body-${id}`,
          "attributes": {
            "ApproximateReceiveCount": "1",
            "SentTimestamp": "1545082649183",
            "SenderId": "AIDAIENQZJOLO23YVJ4VO",
            "ApproximateFirstReceiveTimestamp": "1545082649185"
          },
          "messageAttributes": {},
          "md5OfBody": "e4e68fb7bd0e697a0ae8f1bb342846b3",
          "eventSource": "aws:sqs",
          "eventSourceARN": `arn:aws:sqs:us-east-2:123456789012:${queueName}`,
          "awsRegion": "us-east-2"
        };
      })
    };
  };

  const run = (Queue, event) => {
    const request = new Request(event);
    return new Promise((resolve, reject) => {
      const response = new Response(resolve, reject);
      new Queue(request, response);
    });
  };

  class PartialQueue extends SQS {
    get partialBatchResponse() {
      return true;
    }
  }

  it('sets req and res on itself', async () => {
    const request = new Request(createEvent());
    await new Promise((resolve, reject) => {
      const response = new Response(resolve, reject);
      const queue = new SQS(request, response);

      expect(queue.req).toEqual(request);
      expect(queue.res).toEqual(response);
    });
  });

  it('does not report partial batch failures by default', () => {
    expect(Object.getOwnPropertyDescriptor(SQS.prototype, 'partialBatchResponse').get.call({})).toBeFalse();
  });

  it('calls message once per record with the record', async () => {
    spyOn(SQS.prototype, 'message');

    await run(SQS, createEvent());

    expect(SQS.prototype.message).toHaveBeenCalledTimes(3);
    ['a', 'b', 'c'].forEach((id) => {
      expect(SQS.prototype.message).toHaveBeenCalledWith(jasmine.objectContaining({
        messageId: `message-${id}`,
        body: `body-${id}`
      }));
    });
  });

  it('resolves with handler results when all messages succeed', async () => {
    spyOn(SQS.prototype, 'message').and.callFake(async record => record.body);

    const results = await run(SQS, createEvent());

    expect(results).toEqual(['body-a', 'body-b', 'body-c']);
  });

  it('processes a standard queue batch in parallel', async () => {
    const started = [];
    let release;
    const gate = new Promise((resolve) => { release = resolve; });
    spyOn(SQS.prototype, 'message').and.callFake(async (record) => {
      started.push(record.messageId);
      if (started.length === 3) {
        release();
      }
      await gate;
    });

    await run(SQS, createEvent());

    expect(started).toEqual(['message-a', 'message-b', 'message-c']);
  });

  it('rejects and logs the error when a message handler rejects', async () => {
    const error = new Error('message failed');
    spyOn(SQS.prototype, 'message').and.callFake(async (record) => {
      if (record.messageId === 'message-b') {
        throw error;
      }
    });
    spyOn(console, 'error');

    await expectAsync(run(SQS, createEvent())).toBeRejectedWith(error);
    expect(console.error).toHaveBeenCalledOnceWith(error);
    expect(SQS.prototype.message).toHaveBeenCalledTimes(3);
  });

  it('rejects when a non-async message handler throws synchronously', async () => {
    const error = new Error('sync failure');
    class SyncQueue extends SQS {
      message() {
        throw error;
      }
    }
    spyOn(console, 'error');

    await expectAsync(run(SyncQueue, createEvent())).toBeRejectedWith(error);
  });

  it('resolves with empty batchItemFailures when partial responses are enabled and all succeed', async () => {
    const result = await run(PartialQueue, createEvent());

    expect(result).toEqual({batchItemFailures: []});
  });

  it('resolves with only the failed messages when partial responses are enabled', async () => {
    const error = new Error('message failed');
    spyOn(PartialQueue.prototype, 'message').and.callFake(async (record) => {
      if (record.messageId !== 'message-b') {
        throw error;
      }
    });
    spyOn(console, 'error');

    const result = await run(PartialQueue, createEvent());

    expect(result).toEqual({
      batchItemFailures: [
        {itemIdentifier: 'message-a'},
        {itemIdentifier: 'message-c'}
      ]
    });
    expect(console.error).toHaveBeenCalledTimes(2);
    expect(console.error).toHaveBeenCalledWith(error);
  });

  it('processes a FIFO queue batch one message at a time in order', async () => {
    const log = [];
    spyOn(SQS.prototype, 'message').and.callFake(async (record) => {
      log.push(`start ${record.messageId}`);
      await new Promise(resolve => setTimeout(resolve, 1));
      log.push(`end ${record.messageId}`);
      return record.body;
    });

    const results = await run(SQS, createEvent('orders.fifo'));

    expect(log).toEqual([
      'start message-a', 'end message-a',
      'start message-b', 'end message-b',
      'start message-c', 'end message-c'
    ]);
    expect(results).toEqual(['body-a', 'body-b', 'body-c']);
  });

  it('stops a FIFO batch at the first failure and rejects', async () => {
    const error = new Error('message failed');
    spyOn(SQS.prototype, 'message').and.callFake(async (record) => {
      if (record.messageId === 'message-b') {
        throw error;
      }
    });
    spyOn(console, 'error');

    await expectAsync(run(SQS, createEvent('orders.fifo'))).toBeRejectedWith(error);
    expect(SQS.prototype.message).toHaveBeenCalledTimes(2);
    expect(console.error).toHaveBeenCalledOnceWith(error);
  });

  it('reports the failed and unprocessed FIFO messages when partial responses are enabled', async () => {
    const error = new Error('message failed');
    spyOn(PartialQueue.prototype, 'message').and.callFake(async (record) => {
      if (record.messageId === 'message-b') {
        throw error;
      }
    });
    spyOn(console, 'error');

    const result = await run(PartialQueue, createEvent('orders.fifo'));

    expect(result).toEqual({
      batchItemFailures: [
        {itemIdentifier: 'message-b'},
        {itemIdentifier: 'message-c'}
      ]
    });
    expect(PartialQueue.prototype.message).toHaveBeenCalledTimes(2);
    expect(console.error).toHaveBeenCalledOnceWith(error);
  });

});
