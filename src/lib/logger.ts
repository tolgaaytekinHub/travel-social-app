// Logger utility with timestamp formatting
export class Logger {
  private static formatTimestamp(): string {
    const now = new Date();
    const date = now.toLocaleDateString('tr-TR');
    const time = now.toLocaleTimeString('tr-TR', { 
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZone: 'Europe/Istanbul'
    });
    return `${date} ${time}`;
  }

  private static formatMessage(level: string, category: string, message: string): string {
    const timestamp = this.formatTimestamp();
    return `[${timestamp}] ${level} [${category}] ${message}`;
  }

  static info(category: string, message: string, data?: any): void {
    const formattedMessage = this.formatMessage('INFO', category, message);
    if (data) {
      console.log(formattedMessage, data);
    } else {
      console.log(formattedMessage);
    }
  }

  static error(category: string, message: string, error?: any): void {
    const formattedMessage = this.formatMessage('ERROR', category, message);
    if (error) {
      console.error(formattedMessage, error);
    } else {
      console.error(formattedMessage);
    }
  }

  static warn(category: string, message: string, data?: any): void {
    const formattedMessage = this.formatMessage('WARN', category, message);
    if (data) {
      console.warn(formattedMessage, data);
    } else {
      console.warn(formattedMessage);
    }
  }

  static debug(category: string, message: string, data?: any): void {
    const formattedMessage = this.formatMessage('DEBUG', category, message);
    if (data) {
      console.debug(formattedMessage, data);
    } else {
      console.debug(formattedMessage);
    }
  }

  // API specific methods with emojis for better visibility
  static apiStart(endpoint: string): void {
    this.info('API', `🚀 ${endpoint} isteği başladı`);
  }

  static apiAuth(message: string, data?: any): void {
    this.info('AUTH', `🔐 ${message}`, data);
  }

  static apiAuthError(message: string): void {
    this.error('AUTH', `❌ ${message}`);
  }

  static apiAuthSuccess(message: string, data?: any): void {
    this.info('AUTH', `✅ ${message}`, data);
  }

  static apiDb(message: string, duration?: number): void {
    const msg = duration ? `${message} (${duration}ms)` : message;
    this.info('DB', `🔌 ${msg}`);
  }

  static apiDbSuccess(message: string, duration?: number): void {
    const msg = duration ? `${message} (${duration}ms)` : message;
    this.info('DB', `✅ ${msg}`);
  }

  static apiUser(message: string, data?: any): void {
    this.info('USER', `👤 ${message}`, data);
  }

  static apiUserSuccess(message: string, data?: any): void {
    this.info('USER', `✅ ${message}`, data);
  }

  static apiUserError(message: string): void {
    this.error('USER', `❌ ${message}`);
  }

  static apiData(message: string, data?: any): void {
    this.info('DATA', `📋 ${message}`, data);
  }

  static apiValidation(message: string): void {
    this.info('VALIDATION', `✔️ ${message}`);
  }

  static apiValidationError(message: string, data?: any): void {
    this.error('VALIDATION', `❌ ${message}`, data);
  }

  static apiCreate(message: string, duration?: number): void {
    const msg = duration ? `${message} (${duration}ms)` : message;
    this.info('CREATE', `💾 ${msg}`);
  }

  static apiCreateSuccess(message: string, data?: any, duration?: number): void {
    const msg = duration ? `${message} (${duration}ms)` : message;
    this.info('CREATE', `✅ ${msg}`, data);
  }

  static apiComplete(endpoint: string, duration: number): void {
    this.info('API', `🏁 ${endpoint} tamamlandı (${duration}ms)`);
  }

  static apiError(endpoint: string, error: unknown, duration?: number, context?: any): void {
    const timestamp = this.getTimestamp();
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const errorStack = error instanceof Error ? error.stack : undefined;
    
    console.error(`💥 [API ERROR] ${endpoint}`, {
      error: errorMessage,
      stack: errorStack,
      context,
      duration: duration ? `${duration}ms` : undefined,
      timestamp,
      fullError: error
    });
  }

  static dbOperation(operation: string, table: string, data?: any): void {
    const timestamp = this.getTimestamp();
    console.log(`🗄️ [DB] ${operation} on ${table}`, {
      data: data ? JSON.stringify(data, null, 2) : undefined,
      timestamp
    });
  }

  static transaction(action: string, details?: any): void {
    const timestamp = this.getTimestamp();
    console.log(`🔄 [TRANSACTION] ${action}`, {
      details,
      timestamp
    });
  }
}
