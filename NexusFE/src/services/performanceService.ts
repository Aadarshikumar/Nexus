import { getCLS, getFID, getFCP, getLCP, getTTFB } from 'web-vitals';

interface WebVitalsMetrics {
  LCP?: number;  // Largest Contentful Paint
  FID?: number;  // First Input Delay
  CLS?: number;  // Cumulative Layout Shift
  FCP?: number;  // First Contentful Paint
  TTFB?: number; // Time to First Byte
}

interface PerformanceData {
  metrics: WebVitalsMetrics;
  navigationTiming: any;
  resourceTiming: any;
}

class PerformanceMonitor {
  private metrics: WebVitalsMetrics = {};
  private navigationStart: number = performance.now();

  constructor() {
    this.initializeVitals();
    this.trackNavigationTiming();
  }

  /**
   * Initialize Web Vitals tracking
   */
  private initializeVitals(): void {
    // Largest Contentful Paint
    getLCP((metric) => {
      this.metrics.LCP = metric.value;
      this.reportMetric('LCP', metric.value);
    });

    // First Input Delay
    getFID((metric) => {
      this.metrics.FID = metric.value;
      this.reportMetric('FID', metric.value);
    });

    // Cumulative Layout Shift
    getCLS((metric) => {
      this.metrics.CLS = metric.value;
      this.reportMetric('CLS', metric.value);
    });

    // First Contentful Paint
    getFCP((metric) => {
      this.metrics.FCP = metric.value;
      this.reportMetric('FCP', metric.value);
    });

    // Time to First Byte
    getTTFB((metric) => {
      this.metrics.TTFB = metric.value;
      this.reportMetric('TTFB', metric.value);
    });
  }

  /**
   * Track Navigation Timing API data
   */
  private trackNavigationTiming(): void {
    if (!window.performance || !window.performance.timing) return;

    window.addEventListener('load', () => {
      setTimeout(() => {
        const timing = performance.timing;
        const navigationTiming = {
          domContentLoaded: timing.domContentLoadedEventEnd - timing.navigationStart,
          loadComplete: timing.loadEventEnd - timing.navigationStart,
          timeToFirstByte: timing.responseStart - timing.navigationStart,
          domInteractive: timing.domInteractive - timing.navigationStart,
        };

        console.log('Navigation Timing:', navigationTiming);
        this.sendMetricsToAnalytics(navigationTiming);
      }, 0);
    });
  }

  /**
   * Get current metrics
   */
  getMetrics(): PerformanceData {
    return {
      metrics: this.metrics,
      navigationTiming: performance.timing,
      resourceTiming: performance.getEntriesByType('resource'),
    };
  }

  /**
   * Report individual metric
   */
  private reportMetric(name: string, value: number): void {
    const isBad = (metricName: string, metricValue: number): boolean => {
      switch (metricName) {
        case 'LCP':
          return metricValue > 2500;
        case 'FID':
          return metricValue > 100;
        case 'CLS':
          return metricValue > 0.1;
        case 'FCP':
          return metricValue > 1800;
        case 'TTFB':
          return metricValue > 600;
        default:
          return false;
      }
    };

    const status = isBad(name, value) ? 'poor' : 'good';
    console.log(`${name}: ${value.toFixed(2)}ms [${status}]`);

    // Send to analytics if poor
    if (status === 'poor') {
      this.sendMetricsToAnalytics({ [name]: value });
    }
  }

  /**
   * Send metrics to analytics/Sentry
   */
  private sendMetricsToAnalytics(data: any): void {
    // Check if Sentry is initialized
    if (window.__SENTRY_RELEASE__) {
      try {
        // Send to Sentry if available
        if (window.Sentry) {
          window.Sentry.captureMessage('Performance Metrics', {
            level: 'info',
            contexts: {
              performance: data,
            },
          });
        }
      } catch (error) {
        console.error('Failed to send metrics to Sentry:', error);
      }
    }
  }

  /**
   * Track API response time
   */
  trackAPICall(url: string, duration: number): void {
    const threshold = 500; // 500ms threshold
    if (duration > threshold) {
      console.warn(`Slow API call: ${url} took ${duration}ms`);
      this.sendMetricsToAnalytics({
        type: 'api_slow',
        url,
        duration,
      });
    }
  }

  /**
   * Track resource loading
   */
  trackResourceLoad(resourceName: string, duration: number): void {
    const threshold = 1000; // 1s threshold
    if (duration > threshold) {
      console.warn(`Slow resource load: ${resourceName} took ${duration}ms`);
    }
  }

  /**
   * Get performance summary
   */
  getSummary(): string {
    const { LCP, FID, CLS, FCP, TTFB } = this.metrics;
    return `
      LCP: ${LCP?.toFixed(2) || 'N/A'}ms
      FID: ${FID?.toFixed(2) || 'N/A'}ms
      CLS: ${CLS?.toFixed(4) || 'N/A'}
      FCP: ${FCP?.toFixed(2) || 'N/A'}ms
      TTFB: ${TTFB?.toFixed(2) || 'N/A'}ms
    `;
  }
}

export const performanceMonitor = new PerformanceMonitor();

// Make available globally for debugging
declare global {
  interface Window {
    performanceMonitor?: PerformanceMonitor;
    __SENTRY_RELEASE__?: string;
    Sentry?: any;
  }
}

window.performanceMonitor = performanceMonitor;
