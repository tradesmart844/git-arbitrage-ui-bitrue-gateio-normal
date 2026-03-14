import { ISymbol } from '../interfaces/symbol-interface';
import { Symbol } from '../models/symbol';
import { SymbolCrypto } from '../models/symbol-crypto';
import { LogType, SymbolType } from './enums';

export class HelperUtil {
  public static generateRandomAlphanumeric(length: number): string {
    const characters =
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let dateTime = new Date().getTime().toString();
    let result = '';
    if (length > dateTime.length) {
      result += dateTime;
    }
    for (let i = result.length; i < length; i++) {
      const randomIndex = Math.floor(Math.random() * characters.length);
      result += characters.charAt(randomIndex);
    }
    return result;
  }

  public static getSymbol(symbol: ISymbol): ISymbol {
    switch (symbol.type) {
      case SymbolType.CRYPTO:
        return new SymbolCrypto(
          symbol.tradeInterface,
          symbol.segment,
          symbol.token,
          symbol.type,
          symbol.name,
          symbol.uniqueName,
          symbol.lotSize,
          symbol.tickSize,
          symbol.decimalPlace,
          (<SymbolCrypto>symbol).baseSymbol,
          (<SymbolCrypto>symbol).qouteSymbol
        );

      default:
        return new Symbol(
          symbol.tradeInterface,
          symbol.segment,
          symbol.token,
          symbol.type,
          symbol.name,
          symbol.uniqueName,
          symbol.lotSize,
          symbol.tickSize,
          symbol.decimalPlace
        );
    }
  }

  // New dedicated logging methods
  public static logInfo(message: string, data?: any): void {
    HelperUtil.log(message, data, LogType.Info);
  }

  public static logError(message: string, data?: any): void {
    HelperUtil.log(message, data, LogType.Error);
  }

  public static logWarn(message: string, data?: any): void {
    HelperUtil.log(message, data, LogType.Warning);
  }

  public static logDebug(message: string, data?: any): void {
    HelperUtil.log(message, data, LogType.Debug);
  }

  public static log(message: string, data?: any, logType: LogType = LogType.Info): void {
    const date = new Date();
    const istTime = new Date(date.getTime() + (5 * 60 + 30) * 60000);
    const timestamp = istTime.toISOString().replace('Z', '+05:30');

    let style = '';
    let prefix = '';
    let consoleMethod: Function = console.log;

    switch (logType) {
      case LogType.Info:
        prefix = '[INFO]';
        style = 'color: white; font-weight: bold;';
        consoleMethod = console.info;
        break;
      case LogType.Warning:
        prefix = '[WARN]';
        style = 'color: orange; font-weight: bold;';
        consoleMethod = console.warn;
        break;
      case LogType.Error:
        prefix = '[ERROR]';
        style = 'color: red; font-weight: bold;';
        consoleMethod = console.error;
        break;
      case LogType.Debug:
        prefix = '[DEBUG]';
        style = 'color: blue; font-weight: bold;';
        consoleMethod = console.debug;
        break;
      default:
        prefix = '';
        style = '';
        consoleMethod = console.log;
        break;
    }

    const formattedMessage = `%c[${timestamp}] ${prefix} ${message}`;

    if (data) {
      consoleMethod(formattedMessage, style, data);
    } else {
      consoleMethod(formattedMessage, style);
    }
  }
}
