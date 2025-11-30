const axios = require('axios');

class EventPublisher {
  constructor(serviceDiscovery, circuitBreaker) {
    this.serviceDiscovery = serviceDiscovery;
    this.circuitBreaker = circuitBreaker;
    this.eventBusURL = null;
  }

  async getEventBusURL() {
    if (!this.eventBusURL) {
      this.eventBusURL = await this.serviceDiscovery.getServiceURL('event-bus');
    }
    return this.eventBusURL;
  }

  async publish(eventType, eventData) {
    try {
      const eventBusURL = await this.getEventBusURL();
      const url = `${eventBusURL}/api/events/publish`;

      const event = {
        type: eventType,
        timestamp: new Date().toISOString(),
        data: eventData,
        source: 'order-service'
      };

      await this.circuitBreaker.callService(() =>
        axios.post(url, event, { timeout: 5000 })
      );

      console.log(`Event published: ${eventType}`);
      return { success: true, eventId: event.timestamp };
    } catch (error) {
      console.error(`Failed to publish event ${eventType}:`, error.message);
      
      // Fallback: Log event for later processing
      this.logEventForRetry(event);
      
      return { success: false, message: error.message };
    }
  }

  async publishBatch(events) {
    try {
      const eventBusURL = await this.getEventBusURL();
      const url = `${eventBusURL}/api/events/publish-batch`;

      const formattedEvents = events.map(event => ({
        type: event.type,
        timestamp: new Date().toISOString(),
        data: event.data,
        source: 'order-service'
      }));

      await this.circuitBreaker.callService(() =>
        axios.post(url, { events: formattedEvents }, { timeout: 10000 })
      );

      console.log(`Batch of ${events.length} events published`);
      return { success: true };
    } catch (error) {
      console.error('Failed to publish event batch:', error.message);
      
      // Fallback: Log events for later processing
      events.forEach(event => this.logEventForRetry(event));
      
      return { success: false, message: error.message };
    }
  }

  logEventForRetry(event) {
    // In a real implementation, this would store events in a database or message queue
    // for retry when the event bus is available again
    console.log('Event logged for retry:', {
      type: event.type,
      timestamp: event.timestamp,
      data: event.data
    });
  }

  async subscribe(eventTypes, callback) {
    try {
      const eventBusURL = await this.getEventBusURL();
      const url = `${eventBusURL}/api/events/subscribe`;

      const subscription = {
        service: 'order-service',
        eventTypes,
        callbackUrl: await this.getCallbackURL()
      };

      await this.circuitBreaker.callService(() =>
        axios.post(url, subscription, { timeout: 5000 })
      );

      console.log(`Subscribed to events: ${eventTypes.join(', ')}`);
      return { success: true };
    } catch (error) {
      console.error('Failed to subscribe to events:', error.message);
      return { success: false, message: error.message };
    }
  }

  async getCallbackURL() {
    // This should return the URL where this service can receive events
    // In a real implementation, this would be configured or discovered
    const serviceURL = await this.serviceDiscovery.getServiceURL('order-service');
    return `${serviceURL}/api/events/webhook`;
  }
}

module.exports = EventPublisher;