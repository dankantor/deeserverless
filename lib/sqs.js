class SQS {

  /**
   * @constructs
   * @description Create a new SQS object. This will call the instance method message(..)
   *  (eg [FILE SYSTEM]/sqs/queue-name message(..)) for each event record and set
   *  Request -> this.req and Response -> this.res.
   *
   *  Standard queue batches are processed in parallel. FIFO queue batches are processed
   *  one message at a time in order, and processing stops at the first failure.
   *
   *  By default, if any message handler rejects, the errors are logged and the invocation is
   *  rejected so SQS redelivers the whole batch. Override partialBatchResponse to return true
   *  to instead resolve with { batchItemFailures: [..] } so only the failed messages
   *  (and, for FIFO queues, the unprocessed messages after the failure) are redelivered.
   * @param {Request} request - The Request object passed to your Class
   * @param {Response} response - The Response object passed to your Class
   */
  constructor(req, res) {
    this.req = req;
    this.res = res;

    this.#process()
      .then((result) => {
        res.resolve(result);
      })
      .catch((error) => {
        res.reject(error);
      });
  }

  /**
   * @type {boolean}
   * @readonly
   * @description Override with a getter that returns true to report partial batch
   *  failures instead of rejecting the whole batch. It must be a getter (not a class
   *  field) as it is read while the constructor is running. Only enable this when the
   *  event source mapping has FunctionResponseTypes set to ReportBatchItemFailures,
   *  otherwise Lambda treats the response as a success and failed messages are deleted.
   * @default false
   * @example
   * get partialBatchResponse() {
   *   return true;
   * }
   */
  get partialBatchResponse() {
    return false;
  }

  /**
   * @description Called once per message in the batch. Override this to do work.
   *  Reject (or throw) to mark the message as failed.
   * @param {object} record - The SQS record (messageId, body, attributes, messageAttributes, etc)
   */
  async message(record) {}

  /**
   * @type {boolean}
   * @private
   * @readonly
   * @description true if the batch came from a FIFO queue
   */
  get #isFifo() {
    return this.req.event.Records[0]?.eventSourceARN?.endsWith('.fifo') === true;
  }

  /**
   * @description Runs the message handler for every record and settles the batch
   * @private
   */
  async #process() {
    const records = this.req.event.Records;
    const outcomes = this.#isFifo ? await this.#sequential(records) : await this.#parallel(records);

    const failures = [];
    outcomes.forEach((outcome, index) => {
      if (outcome.status !== 'fulfilled') {
        failures.push({record: records[index], outcome});
      }
    });
    failures.forEach(({outcome}) => {
      if (outcome.status === 'rejected') {
        console.error(outcome.reason);
      }
    });

    if (this.partialBatchResponse === true) {
      return {
        batchItemFailures: failures.map(({record}) => {
          return {itemIdentifier: record.messageId};
        })
      };
    }
    if (failures.length > 0) {
      throw failures[0].outcome.reason;
    }
    return outcomes.map(outcome => outcome.value);
  }

  /**
   * @description Runs the handler so that a synchronous throw becomes a rejection
   * @private
   */
  async #handle(record) {
    return this.message(record);
  }

  #parallel(records) {
    return Promise.allSettled(records.map(record => this.#handle(record)));
  }

  /**
   * @description Processes records in order and stops at the first failure. Records
   *  after the failure are marked as skipped so ordering is preserved on redelivery.
   * @private
   */
  async #sequential(records) {
    const outcomes = [];
    let failed = false;
    for (const record of records) {
      if (failed) {
        outcomes.push({status: 'skipped'});
        continue;
      }
      try {
        outcomes.push({status: 'fulfilled', value: await this.#handle(record)});
      } catch (error) {
        failed = true;
        outcomes.push({status: 'rejected', reason: error});
      }
    }
    return outcomes;
  }

}

export {SQS};
