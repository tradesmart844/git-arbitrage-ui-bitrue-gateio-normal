import { EventEmitter, Injectable, Output } from '@angular/core';
import { ArbitragePair } from '../models/arbitrage-pair';
import { AppService } from './app.service';
import {
  MessageTypes,
  OrderType,
  Segment,
  TradeInterface,
  TransactionType,
} from '../helpers/enums';
import { MarketDataContainer } from '../models/market-data-container';
import { cloneDeep } from 'lodash';
import { HelperUtil } from '../helpers/helper-util';
import { SymbolCrypto } from '../models/symbol-crypto';
import { SymbolManagerService } from './symbol-manager.service';
import { MarketDataService } from './market-data.service';
import { OrderService } from './order.service';
import { Subscription } from 'rxjs';
import { MessageDataInterface } from '../interfaces/message-data-interface';
import { ISymbol } from '../interfaces/symbol-interface';
import { ILoanRatioInfo } from '../interfaces/loan-ratio-info-interface';
import { GateIOApiInteractiveService } from './gateio-api-interactive.service';

const DEFAULT_LTV = 0.7; // Default Loan-to-Value for manual borrow-to-arbitrage when loanRatio is skipped.

@Injectable({
  providedIn: 'root',
})
export class ArbitrageService {
  @Output() arbitrageEvents: EventEmitter<MessageDataInterface<any>> =
    new EventEmitter<MessageDataInterface<any>>();
  arbitragePairs: ArbitragePair[] = [];
  usdtBalance = 800;
  marketDataSubscription: Subscription | undefined;
  appSubscription: Subscription | undefined;
  isBorrowFlowInProgress: boolean = false;
  borrowFlowQueue: ArbitragePair[] = [];
  allowBorrowQueue: boolean = true;
  enableAutoQueuingForBorrowFlow: boolean = false; // New property to disable auto-queuing by default

  constructor(
    private appService: AppService,
    private symbolManagerService: SymbolManagerService,
    private marketDataService: MarketDataService,
    private orderService: OrderService,
    private gateioApiInteractiveService: GateIOApiInteractiveService
  ) {
    this.appSubscription = this.appService.appEvents.subscribe(
      (message: MessageDataInterface<any>) => {
        // Handle different types of messages
        switch (message.MessageType) {
          case MessageTypes.APP_READY_EVENT:
            this.onAppReady.bind(this)(message.Data as string);
            break;
        }
      }
    );

    this.marketDataSubscription =
      this.marketDataService.marketDataEvents.subscribe(
        (message: MessageDataInterface<any>) => {
          // Handle different types of messages
          switch (message.MessageType) {
            case MessageTypes.MARKET_DEPTH_MESSAGE_EVENT:
              this.onMarketData.bind(this)(message.Data as MarketDataContainer);
              break;
          }
        }
      );
  }

  async resetBorrowQueue() {
    if (this.allowBorrowQueue) {
      this.allowBorrowQueue = false;
    }
    else {
      this.allowBorrowQueue = true;
    }
  }

  async onAppReady(message: string) {
    let xrpUSDTGateIO = this.symbolManagerService.getSymbol(
      TradeInterface.GateIOApi,
      Segment.GateIO,
      'XRPUSDT'
    );
    let xrpUSDTBitrue = this.symbolManagerService.getSymbol(
      TradeInterface.BiTrueApi,
      Segment.BiTrue,
      'XRPUSDT'
    );
    let xdcUSDTGateIO = this.symbolManagerService.getSymbol(
      TradeInterface.GateIOApi,
      Segment.GateIO,
      'XDCUSDT'
    );
    let xdcUSDTBitrue = this.symbolManagerService.getSymbol(
      TradeInterface.BiTrueApi,
      Segment.BiTrue,
      'XDCUSDT'
    );
    let flrUSDTGateIO = this.symbolManagerService.getSymbol(
      TradeInterface.GateIOApi,
      Segment.GateIO,
      'FLRUSDT'
    );
    let flrUSDTBitrue = this.symbolManagerService.getSymbol(
      TradeInterface.BiTrueApi,
      Segment.BiTrue,
      'FLRUSDT'
    );
    let solUSDTGateIO = this.symbolManagerService.getSymbol(
      TradeInterface.GateIOApi,
      Segment.GateIO,
      'SOLUSDT'
    );
    let solUSDTBitrue = this.symbolManagerService.getSymbol(
      TradeInterface.BiTrueApi,
      Segment.BiTrue,
      'SOLUSDT'
    );
    let bnbUSDTGateIO = this.symbolManagerService.getSymbol(
      TradeInterface.GateIOApi,
      Segment.GateIO,
      'BNBUSDT'
    );
    let bnbUSDTBitrue = this.symbolManagerService.getSymbol(
      TradeInterface.BiTrueApi,
      Segment.BiTrue,
      'BNBUSDT'
    );
    let hypeUSDTBitrue = this.symbolManagerService.getSymbol(
      TradeInterface.BiTrueApi,
      Segment.BiTrue,
      'HYPEUSDT'
    );
    let hypeUSDTGateIO = this.symbolManagerService.getSymbol(
      TradeInterface.GateIOApi,
      Segment.GateIO,
      'HYPEUSDT'
    );
    let xlmUSDTBitrue = this.symbolManagerService.getSymbol(
      TradeInterface.BiTrueApi,
      Segment.BiTrue,
      'XLMUSDT'
    );
    let xlmUSDTGateIO = this.symbolManagerService.getSymbol(
      TradeInterface.GateIOApi,
      Segment.GateIO,
      'XLMUSDT'
    );
    let ltcUSDTBitrue = this.symbolManagerService.getSymbol(
      TradeInterface.BiTrueApi,
      Segment.BiTrue,
      'LTCUSDT'
    );
    let ltcUSDTGateIO = this.symbolManagerService.getSymbol(
      TradeInterface.GateIOApi,
      Segment.GateIO,
      'LTCUSDT'
    );
    let avaxUSDTBitrue = this.symbolManagerService.getSymbol(
      TradeInterface.BiTrueApi,
      Segment.BiTrue,
      'AVAXUSDT'
    );
    let avaxUSDTGateIO = this.symbolManagerService.getSymbol(
      TradeInterface.GateIOApi,
      Segment.GateIO,
      'AVAXUSDT'
    );
    let trxUSDTBitrue = this.symbolManagerService.getSymbol(
      TradeInterface.BiTrueApi,
      Segment.BiTrue,
      'TRXUSDT'
    );
    let trxUSDTGateIO = this.symbolManagerService.getSymbol(
      TradeInterface.GateIOApi,
      Segment.GateIO,
      'TRXUSDT'
    );
    let suiUSDTBitrue = this.symbolManagerService.getSymbol(
      TradeInterface.BiTrueApi,
      Segment.BiTrue,
      'SUIUSDT'
    );
    let suiUSDTGateIO = this.symbolManagerService.getSymbol(
      TradeInterface.GateIOApi,
      Segment.GateIO,
      'SUIUSDT'
    );
    let dotUSDTBitrue = this.symbolManagerService.getSymbol(
      TradeInterface.BiTrueApi,
      Segment.BiTrue,
      'DOTUSDT'
    );
    let dotUSDTGateIO = this.symbolManagerService.getSymbol(
      TradeInterface.GateIOApi,
      Segment.GateIO,
      'DOTUSDT'
    );
    let uniUSDTBitrue = this.symbolManagerService.getSymbol(
      TradeInterface.BiTrueApi,
      Segment.BiTrue,
      'UNIUSDT'
    );
    let uniUSDTGateIO = this.symbolManagerService.getSymbol(
      TradeInterface.GateIOApi,
      Segment.GateIO,
      'UNIUSDT'
    );
    let algoUSDTBitrue = this.symbolManagerService.getSymbol(
      TradeInterface.BiTrueApi,
      Segment.BiTrue,
      'ALGOUSDT'
    );
    let algoUSDTGateIO = this.symbolManagerService.getSymbol(
      TradeInterface.GateIOApi,
      Segment.GateIO,
      'ALGOUSDT'
    );
    let ondoUSDTBitrue = this.symbolManagerService.getSymbol(
      TradeInterface.BiTrueApi,
      Segment.BiTrue,
      'ONDOUSDT'
    );
    let ondoUSDTGateIO = this.symbolManagerService.getSymbol(
      TradeInterface.GateIOApi,
      Segment.GateIO,
      'ONDOUSDT'
    );
    let croUSDTBitrue = this.symbolManagerService.getSymbol(
      TradeInterface.BiTrueApi,
      Segment.BiTrue,
      'CROUSDT'
    );
    let croUSDTGateIO = this.symbolManagerService.getSymbol(
      TradeInterface.GateIOApi,
      Segment.GateIO,
      'CROUSDT'
    );
    let dogeUSDTBitrue = this.symbolManagerService.getSymbol(
      TradeInterface.BiTrueApi,
      Segment.BiTrue,
      'DOGEUSDT'
    );
    let dogeUSDTGateIO = this.symbolManagerService.getSymbol(
      TradeInterface.GateIOApi,
      Segment.GateIO,
      'DOGEUSDT'
    );
    let adaUSDTBitrue = this.symbolManagerService.getSymbol(
      TradeInterface.BiTrueApi,
      Segment.BiTrue,
      'ADAUSDT'
    );
    let adaUSDTGateIO = this.symbolManagerService.getSymbol(
      TradeInterface.GateIOApi,
      Segment.GateIO,
      'ADAUSDT'
    );
    let asterUSDTBitrue = this.symbolManagerService.getSymbol(
      TradeInterface.BiTrueApi,
      Segment.BiTrue,
      'ASTERUSDT'
    );
    let asterUSDTGateIO = this.symbolManagerService.getSymbol(
      TradeInterface.GateIOApi,
      Segment.GateIO,
      'ASTERUSDT'
    );

    let xrpAutoOrder = true;
    let xdcAutoOrder = true;
    let flrAutoOrder = true;
    let solAutoOrder = true;
    let bnbAutoOrder = true;
    let hypeAutoOrder = true;
    let xlmAutoOrder = true;
    let ltcAutoOrder = true;
    let avaxAutoOrder = true;
    let trxAutoOrder = true;
    let suiAutoOrder = true;
    let dotAutoOrder = true;
    let uniAutoOrder = true;
    let algoAutoOrder = true;
    let ondoAutoOrder = true;
    let croAutoOrder = true;
    let dogeAutoOrder = true;
    let adaAutoOrder = true;
    let asterAutoOrder = true;

    if (xrpUSDTGateIO && xrpUSDTBitrue) {
      let arbitragePair = new ArbitragePair(
        MarketDataContainer.empty(xrpUSDTGateIO),
        MarketDataContainer.empty(xrpUSDTBitrue),
        undefined,
        500,
        5000,
        0,
        0,
        true,
        false,
        0.5,
        800,
        false,
        xrpAutoOrder,
        5
      );

      arbitragePair.targetAlertAtMarket = 2;
      this.arbitragePairs.push(arbitragePair);
    }

    if (xdcUSDTGateIO && xdcUSDTBitrue) {
      let arbitragePair = new ArbitragePair(
        MarketDataContainer.empty(xdcUSDTGateIO),
        MarketDataContainer.empty(xdcUSDTBitrue),
        undefined,
        4500,
        10000,
        0,
        1,
        true,
        false,
        2,
        800,
        false,
        xdcAutoOrder,
        2
      );

      arbitragePair.targetAlertAtMarket = 3;
      this.arbitragePairs.push(arbitragePair);
    }

    if (xdcUSDTGateIO && xdcUSDTBitrue) {
      let arbitragePair = new ArbitragePair(
        MarketDataContainer.empty(xdcUSDTBitrue),
        MarketDataContainer.empty(xdcUSDTGateIO),
        undefined,
        4500,
        10000,
        0,
        1,
        false,
        false,
        2,
        800,
        false,
        xdcAutoOrder,
        2
      );

      arbitragePair.targetAlertAtMarket = 0.2;
      this.arbitragePairs.push(arbitragePair);
    }

    if (flrUSDTGateIO && flrUSDTBitrue) {
      let arbitragePair = new ArbitragePair(
        MarketDataContainer.empty(flrUSDTGateIO),
        MarketDataContainer.empty(flrUSDTBitrue),
        undefined,
        80000,
        160000,
        0,
        1,
        true,
        false,
        10,
        800,
        false,
        flrAutoOrder,
        2
      );

      arbitragePair.targetAlertAtMarket = 2;
      this.arbitragePairs.push(arbitragePair);
    }

    if (flrUSDTBitrue && flrUSDTGateIO) {
      let arbitragePair = new ArbitragePair(
        MarketDataContainer.empty(flrUSDTBitrue),
        MarketDataContainer.empty(flrUSDTGateIO),
        undefined,
        80000,
        160000,
        0,
        1,
        false,
        false,
        10,
        800,
        false,
        flrAutoOrder,
        2
      );

      arbitragePair.targetAlertAtMarket = 1;
      this.arbitragePairs.push(arbitragePair);
    }
    // if (xdcUSDTBitrue && xdcUSDTGateIO) {
    //   let arbitragePair = new ArbitragePair(
    //     MarketDataContainer.empty(xdcUSDTBitrue),
    //     MarketDataContainer.empty(xdcUSDTGateIO),
    //     undefined,
    //     8000,
    //     16000,
    //     0,
    //     0,
    //     true,
    //     false,
    //     2,
    //     400,
    //     false,
    //     xdcAutoOrder,
    //     2
    //   );

    //   arbitragePair.targetAlertAtMarket = 0.7;
    //   this.arbitragePairs.push(arbitragePair);
    // }

    if (solUSDTGateIO && solUSDTBitrue) {
      let arbitragePair = new ArbitragePair(
        MarketDataContainer.empty(solUSDTGateIO),
        MarketDataContainer.empty(solUSDTBitrue),
        undefined,
        5000,
        12000,
        0,
        0,
        true,
        false,
        0.2,
        this.usdtBalance,
        false,
        solAutoOrder,
        2
      );

      arbitragePair.targetAlertAtMarket = 1;
      this.arbitragePairs.push(arbitragePair);
    }

    // if (bnbUSDTGateIO && bnbUSDTBitrue) {
    //   let arbitragePair = new ArbitragePair(
    //     MarketDataContainer.empty(bnbUSDTGateIO),
    //     MarketDataContainer.empty(bnbUSDTBitrue),
    //     undefined,
    //     1,
    //     2,
    //     0,
    //     0,
    //     true,
    //     false,
    //     0.003,
    //     this.usdtBalance,
    //     false,
    //     bnbAutoOrder,
    //     2
    //   );

    //   arbitragePair.targetAlertAtMarket = 0.7;

    //   this.arbitragePairs.push(arbitragePair);
    // }

    if (hypeUSDTGateIO && hypeUSDTBitrue) {
      let arbitragePair = new ArbitragePair(
        MarketDataContainer.empty(hypeUSDTGateIO),
        MarketDataContainer.empty(hypeUSDTBitrue),
        undefined,
        25,
        50,
        0,
        0,
        true,
        false,
        0.03,
        this.usdtBalance,
        false,
        hypeAutoOrder,
        2
      );

      arbitragePair.targetAlertAtMarket = 2;

      this.arbitragePairs.push(arbitragePair);
    }

    if (xlmUSDTGateIO && xlmUSDTBitrue) {
      let arbitragePair = new ArbitragePair(
        MarketDataContainer.empty(xlmUSDTGateIO),
        MarketDataContainer.empty(xlmUSDTBitrue),
        undefined,
        3000,
        6000,
        0,
        0,
        true,
        false,
        2,
        this.usdtBalance,
        false,
        xlmAutoOrder,
        2
      );

      arbitragePair.targetAlertAtMarket = 0.7;

      this.arbitragePairs.push(arbitragePair);
    }

    // if (ltcUSDTGateIO && ltcUSDTBitrue) {
    //   let arbitragePair = new ArbitragePair(
    //     MarketDataContainer.empty(ltcUSDTGateIO),
    //     MarketDataContainer.empty(ltcUSDTBitrue),
    //     undefined,
    //     9,
    //     18,
    //     0,
    //     0,
    //     true,
    //     false,
    //     0.004,
    //     this.usdtBalance,
    //     false,
    //     ltcAutoOrder,
    //     2
    //   );

    //   arbitragePair.targetAlertAtMarket = 1;

    //   this.arbitragePairs.push(arbitragePair);
    // }

    // if (avaxUSDTGateIO && avaxUSDTBitrue) {
    //   let arbitragePair = new ArbitragePair(
    //     MarketDataContainer.empty(avaxUSDTGateIO),
    //     MarketDataContainer.empty(avaxUSDTBitrue),
    //     undefined,
    //     1,
    //     2,
    //     0,
    //     0,
    //     true,
    //     false,
    //     0.025,
    //     this.usdtBalance,
    //     false,
    //     avaxAutoOrder,
    //     2
    //   );

    //   arbitragePair.targetAlertAtMarket = 1;
    //   this.arbitragePairs.push(arbitragePair);
    // }

    // if (trxUSDTGateIO && trxUSDTBitrue) {
    //   let arbitragePair = new ArbitragePair(
    //     MarketDataContainer.empty(trxUSDTGateIO),
    //     MarketDataContainer.empty(trxUSDTBitrue),
    //     undefined,
    //     2800,
    //     5600,
    //     0,
    //     0,
    //     true,
    //     false,
    //     7,
    //     this.usdtBalance,
    //     false,
    //     trxAutoOrder,
    //     2
    //   );

    //   arbitragePair.targetAlertAtMarket = 1;
    //   this.arbitragePairs.push(arbitragePair);
    // }

    // if (suiUSDTGateIO && suiUSDTBitrue) {
    //   let arbitragePair = new ArbitragePair(
    //     MarketDataContainer.empty(suiUSDTGateIO),
    //     MarketDataContainer.empty(suiUSDTBitrue),
    //     undefined,
    //     500,
    //     100,
    //     0,
    //     0,
    //     true,
    //     false,
    //     0.3,
    //     this.usdtBalance,
    //     false,
    //     suiAutoOrder,
    //     2
    //   );

    //   arbitragePair.targetAlertAtMarket = 1;
    //   this.arbitragePairs.push(arbitragePair);
    // }

    // if (dotUSDTGateIO && dotUSDTBitrue) {
    //   let arbitragePair = new ArbitragePair(
    //     MarketDataContainer.empty(dotUSDTGateIO),
    //     MarketDataContainer.empty(dotUSDTBitrue),
    //     undefined,
    //     300,
    //     600,
    //     0,
    //     0,
    //     true,
    //     false,
    //     0.3,
    //     this.usdtBalance,
    //     false,
    //     dotAutoOrder,
    //     2
    //   );

    //   arbitragePair.targetAlertAtMarket = 0.7;
    //   this.arbitragePairs.push(arbitragePair);
    // }

    // if (uniUSDTGateIO && uniUSDTBitrue) {
    //   let arbitragePair = new ArbitragePair(
    //     MarketDataContainer.empty(uniUSDTGateIO),
    //     MarketDataContainer.empty(uniUSDTBitrue),
    //     undefined,
    //     120,
    //     240,
    //     0,
    //     0,
    //     true,
    //     false,
    //     1.1,
    //     this.usdtBalance,
    //     false,
    //     uniAutoOrder,
    //     2
    //   );

    //   arbitragePair.targetAlertAtMarket = 2;
    //   this.arbitragePairs.push(arbitragePair);
    // }

    // if (algoUSDTGateIO && algoUSDTBitrue) {
    //   let arbitragePair = new ArbitragePair(
    //     MarketDataContainer.empty(algoUSDTGateIO),
    //     MarketDataContainer.empty(algoUSDTBitrue),
    //     undefined,
    //     5000,
    //     1000,
    //     0,
    //     0,
    //     true,
    //     false,
    //     3,
    //     this.usdtBalance,
    //     false,
    //     algoAutoOrder,
    //     2
    //   );

    //   arbitragePair.targetAlertAtMarket = 0.7;
    //   this.arbitragePairs.push(arbitragePair);
    // }

    // if (ondoUSDTGateIO && ondoUSDTBitrue) {
    //   let arbitragePair = new ArbitragePair(
    //     MarketDataContainer.empty(ondoUSDTGateIO),
    //     MarketDataContainer.empty(ondoUSDTBitrue),
    //     undefined,
    //     1500,
    //     3000,
    //     0,
    //     0,
    //     true,
    //     false,
    //     14,
    //     this.usdtBalance,
    //     false,
    //     ondoAutoOrder,
    //     2
    //   );

    //   arbitragePair.targetAlertAtMarket = 2;
    //   this.arbitragePairs.push(arbitragePair);
    // }

    // if (croUSDTGateIO && croUSDTBitrue) {
    //   let arbitragePair = new ArbitragePair(
    //     MarketDataContainer.empty(croUSDTGateIO),
    //     MarketDataContainer.empty(croUSDTBitrue),
    //     undefined,
    //     7000,
    //     14000,
    //     0,
    //     0,
    //     true,
    //     false,
    //     50,
    //     this.usdtBalance,
    //     false,
    //     croAutoOrder,
    //     2
    //   );

    //   arbitragePair.targetAlertAtMarket = 1.5;
    //   this.arbitragePairs.push(arbitragePair);
    // }

    // if (dogeUSDTGateIO && dogeUSDTBitrue) {
    //   let arbitragePair = new ArbitragePair(
    //     MarketDataContainer.empty(dogeUSDTGateIO),
    //     MarketDataContainer.empty(dogeUSDTBitrue),
    //     undefined,
    //     5000,
    //     10000,
    //     0,
    //     0,
    //     true,
    //     false,
    //     5,
    //     this.usdtBalance,
    //     false,
    //     dogeAutoOrder,
    //     2
    //   );

    //   arbitragePair.targetAlertAtMarket = 0.7;
    //   this.arbitragePairs.push(arbitragePair);
    // }

    // if (adaUSDTGateIO && adaUSDTBitrue) {
    //   let arbitragePair = new ArbitragePair(
    //     MarketDataContainer.empty(adaUSDTGateIO),
    //     MarketDataContainer.empty(adaUSDTBitrue),
    //     undefined,
    //     1000,
    //     2000,
    //     0,
    //     0,
    //     true,
    //     false,
    //     7,
    //     this.usdtBalance,
    //     false,
    //     adaAutoOrder,
    //     2
    //   );

    //   arbitragePair.targetAlertAtMarket = 1;
    //   this.arbitragePairs.push(arbitragePair);
    // }

    if (asterUSDTGateIO && asterUSDTBitrue) {
      let arbitragePair = new ArbitragePair(
        MarketDataContainer.empty(asterUSDTGateIO),
        MarketDataContainer.empty(asterUSDTBitrue),
        undefined,
        800,
        2000,
        0,
        0,
        true,
        false,
        1,
        this.usdtBalance,
        false,
        asterAutoOrder,
        2
      );

      arbitragePair.targetAlertAtMarket = 1;
      this.arbitragePairs.push(arbitragePair);
    }

    this.onArbitrageUpdate();
  }

  onArbitrageUpdate() {
    this.arbitrageEvents.emit({
      MessageType: MessageTypes.ARBITRAGE_UPDATE_EVENT,
      Data: this.arbitragePairs,
    });
  }

  addToBorrowQueue(arbitragePair: ArbitragePair) {
    const existingPairIndex = this.borrowFlowQueue.findIndex(pair =>
      pair.sellMarketDataContainer.symbol.token === arbitragePair.sellMarketDataContainer.symbol.token &&
      pair.buyMarketDataContainer.symbol.token === arbitragePair.buyMarketDataContainer.symbol.token
    );

    if (existingPairIndex > -1) {
      // Update existing entry with latest data
      this.borrowFlowQueue[existingPairIndex] = arbitragePair;
    } else {
      // Add new pair to the queue
      this.borrowFlowQueue.push(arbitragePair);
    }

    // Sort the queue by profitPerAtMarketPrice (descending)
    this.borrowFlowQueue.sort((a, b) => b.profitPerAtMarketPrice - a.profitPerAtMarketPrice);
    HelperUtil.logInfo(`[ArbitrageService] Added/Updated arbitrage pair in borrow queue: ${arbitragePair.pairName}`);
    this.processBorrowQueue(); // This will be called externally or by a timer
  }

  async processBorrowQueue() {
    if (this.isBorrowFlowInProgress || this.borrowFlowQueue.length === 0) {
      return;
    }

    // Take the most profitable pair from the queue
    const arbitragePair = this.borrowFlowQueue.shift(); // remove the first item

    if (arbitragePair) {
      console.log('[ArbitrageService] Processing borrow-to-arbitrage for:', arbitragePair.pairName);

      await this.executeBorrowToArbitrage(arbitragePair); // Call the new method
    }
  }

  async executeBorrowToArbitrage(arbitragePair: ArbitragePair) {
    this.isBorrowFlowInProgress = true;
    try {
      HelperUtil.logInfo('[ArbitrageService] Executing borrow-to-arbitrage for:', arbitragePair.pairName);

      // 1. Determine initial sellQuantity
      const initialSellQuantity = arbitragePair.sellQuantity;
      if (!initialSellQuantity || initialSellQuantity <= 0) {
        HelperUtil.logWarn('[ArbitrageService] Initial sell quantity is invalid or zero for', arbitragePair.pairName);
        return;
      }

      // 2. Calculate required borrow capability with a 5% buffer
      const requiredBorrowCapability = initialSellQuantity * 1.05;
      HelperUtil.logInfo(`[ArbitrageService] Required borrow capability for ${arbitragePair.pairName}: ${requiredBorrowCapability}`);

      // 3. Call Gate.io service to check loan ratio (max borrowable amount)
      const borrowCurrency = (<SymbolCrypto>arbitragePair.sellMarketDataContainer.symbol).baseSymbol;
      const collateralCurrency = 'USDT'; // As per requirements

      const { maxBorrowableAmount, ltv } = await this.gateioApiInteractiveService.loanRatio(
        collateralCurrency,
        borrowCurrency
      );
      HelperUtil.logInfo(`[ArbitrageService] Max borrowable amount for ${borrowCurrency} on Gate.io: ${maxBorrowableAmount}, LTV: ${ltv}`);

      if (maxBorrowableAmount < requiredBorrowCapability) {
        HelperUtil.logWarn(`[ArbitrageService] Insufficient borrow capability for ${arbitragePair.pairName}. Max borrowable: ${maxBorrowableAmount}, Required: ${requiredBorrowCapability}`);
        return;
      }

      // 4a. Immediately re-run arbitragePair.calculate() to get the most current data
      arbitragePair.calculate();
      HelperUtil.logInfo(`[ArbitrageService] Re-calculated arbitrage pair for latest market data: ${arbitragePair.pairName}`);

      // 4b. Perform a final profitability check
      if (arbitragePair.profitPerAtMarketPrice <= arbitragePair.targetAlertAtMarket) {
        HelperUtil.logWarn(`[ArbitrageService] Opportunity no longer profitable after re-calculation for ${arbitragePair.pairName}`);
        return;
      }
      HelperUtil.logInfo(`[ArbitrageService] Final profitability check passed for ${arbitragePair.pairName}. Profit: ${arbitragePair.profitPerAtMarketPrice}`);

      // 4b. Re-check Bitrue buy side funds before placing loan
      if (!this.hasSufficientFundsForBuy(arbitragePair)) {
        HelperUtil.logWarn(`[ArbitrageService] Insufficient USDT balance on Bitrue for buy side of ${arbitragePair.pairName} during final check. Skipping loan placement.`);
        return;
      }
      HelperUtil.logInfo(`[ArbitrageService] Final Bitrue funds check passed for ${arbitragePair.pairName}.`);

      // 4c. Calculate required USDT vs Borrow collateral ratio
      const borrowCurrencySymbolName = (<SymbolCrypto>arbitragePair.sellMarketDataContainer.symbol).baseSymbol;
      const collateralCurrencySymbol = this.symbolManagerService.getSymbol(TradeInterface.GateIOApi, Segment.GateIO, borrowCurrency + collateralCurrency);

      if (!collateralCurrencySymbol) {
        HelperUtil.logError(`[ArbitrageService] Could not find collateral currency symbol for ${borrowCurrency + collateralCurrency}`);
        return;
      }

      let borrowCurrencyVsCollateralPrice = 0;
      const directPair = `${borrowCurrencySymbolName}${collateralCurrency}`;
      const borrowCurrencyUsdtMarketData = this.marketDataService.getMarketDataContainer(TradeInterface.GateIOApi, Segment.GateIO, directPair);

      if (borrowCurrencyUsdtMarketData) {
        borrowCurrencyVsCollateralPrice = borrowCurrencyUsdtMarketData.marketDepths.bids[0]?.price || 0; // Use best bid for conversion
      }

      if (borrowCurrencyVsCollateralPrice === 0) {
        HelperUtil.logError(`[ArbitrageService] Could not fetch direct market price for ${directPair} from MarketDataService.`);
        return;
      }
      HelperUtil.logInfo(`[ArbitrageService] Direct market price for ${borrowCurrencySymbolName}/${collateralCurrency} from MarketDataService: ${borrowCurrencyVsCollateralPrice}`);

      const requiredCollateral = (requiredBorrowCapability * borrowCurrencyVsCollateralPrice) / ltv;

      HelperUtil.logInfo(`[ArbitrageService] Calculated required collateral: ${requiredCollateral}`);

      let body = {
        collateralAmount: requiredCollateral.toFixed(collateralCurrencySymbol.decimalPlace),
        collateralCurrency: collateralCurrency,
        borrowAmount: requiredBorrowCapability.toFixed(arbitragePair.sellMarketDataContainer.symbol.decimalPlace),
        borrowCurrency: borrowCurrencySymbolName
      };

      HelperUtil.logInfo(`[ArbitrageService] placeCollateralLoan body: ` + JSON.stringify(body));

      // Allow only one borrow-to-arbitrage flow at a time
      if (this.allowBorrowQueue) {
        this.allowBorrowQueue = false;
      }
      else {
        HelperUtil.logWarn(`[ArbitrageService] Borrow-to-arbitrage flow already in progress. Skipping ${arbitragePair.pairName}`);
        return;
      }

      // 4c. Call gateioApiInteractiveService.placeCollateralLoan()
      const loanOrderId = await this.gateioApiInteractiveService.placeMultiCollateralLoan(body.borrowAmount, body.borrowCurrency, [{ currency: body.collateralCurrency, amount: body.collateralAmount }]);

      if (!loanOrderId) {
        HelperUtil.logError(`[ArbitrageService] Failed to place collateral loan for ${arbitragePair.pairName}`);
        return;
      }

      HelperUtil.logInfo(`[ArbitrageService] Successfully placed collateral loan. Order ID: ${loanOrderId}`);

      // 4d. Upon successful borrowing, immediately proceed to place the sell order on GateIO and the buy order on Bitrue.
      let gateioSellOrderSuccess = false;
      try {
        // Place sell order on Gate.io
        await this.placeMarketOrder(arbitragePair); // Assuming placeMarketOrder for immediate execution
        gateioSellOrderSuccess = true;
        HelperUtil.logInfo(`[ArbitrageService] Gate.io sell order placed for ${arbitragePair.pairName}`);

        HelperUtil.logInfo(`[ArbitrageService] Bitrue buy order placing started for ${arbitragePair.pairName}`);
        // Place buy order on Bitrue
        await this.crossBuy(arbitragePair); // Assuming crossBuy for Bitrue
        HelperUtil.logInfo(`[ArbitrageService] Bitrue buy order placed for ${arbitragePair.pairName}`);
      } catch (tradeError: any) {
        HelperUtil.logError(`[ArbitrageService] Error placing trade orders 1 for ${arbitragePair.pairName}`, tradeError);

        // if (gateioSellOrderSuccess) {
        //   // Critical Failure: Half-Executed Arbitrage. Gate.io sell was successful, but Bitrue buy failed.
        //   HelperUtil.logError('[ArbitrageService] CRITICAL: Half-executed arbitrage detected! Gate.io sell succeeded, Bitrue buy failed.');
        //   // Trigger a market BUY order on Gate.io to neutralize the position
        //   try {
        //     // Create a temporary arbitragePair for the emergency buy on Gate.io
        //     const emergencyBuyPair = cloneDeep(arbitragePair);
        //     emergencyBuyPair.buyMarketDataContainer = arbitragePair.sellMarketDataContainer;
        //     emergencyBuyPair.buyMarketPrice = arbitragePair.sellMarketPrice; // Use the sell market price to buy back
        //     emergencyBuyPair.sellQuantity = arbitragePair.sellQuantity; // Buy back the same quantity
        //     emergencyBuyPair.pairName = `EMERGENCY BUY: ${arbitragePair.pairName}`;

        //     await this.placeMarketOrder(emergencyBuyPair); // Place a market buy order on Gate.io
        //     HelperUtil.logWarn(`[ArbitrageService] EMERGENCY BUY order placed on Gate.io to neutralize position for ${arbitragePair.pairName}`);
        //   } catch (emergencyBuyError) {
        //     HelperUtil.logError(`[ArbitrageService] FATAL ERROR: Failed to place emergency BUY order on Gate.io for ${arbitragePair.pairName}`, emergencyBuyError);
        //   }
        // }
        throw tradeError; // Re-throw to be caught by the main catch block
      }

    } catch (error: any) {
      HelperUtil.logError(`[ArbitrageService] Error in borrow-to-arbitrage flow 2 for ${arbitragePair.pairName}`, error.message);
    } finally {
      this.isBorrowFlowInProgress = false;
      this.processBorrowQueue(); // Check for next item in queue
    }
  }

  raiseAlert(arbitragePair: ArbitragePair) {
    // Revert to original logic: raise market alert if conditions met
    if (
      arbitragePair.isMarketAlert &&
      arbitragePair.profitPerAtMarketPrice > arbitragePair.targetAlertAtMarket
    ) {
      this.appService.appEvents.emit({
        MessageType: MessageTypes.ARBITRAGE_PROFIT_MARKET_ALERT,
        Data: arbitragePair,
      });
    }

    if (
      arbitragePair.isLimitAlert &&
      arbitragePair.profitPerAtBestPrice > arbitragePair.targetAlertAtBestSell
    ) {
      this.appService.appEvents.emit({
        MessageType: MessageTypes.ARBITRAGE_PROFIT_LIMIT_ALERT,
        Data: arbitragePair,
      });
    }
  }

  async onMarketData(marketDataContainer: MarketDataContainer) {
    let uniqueKey = marketDataContainer.symbol.GetUniqueKey();

    for (let index = 0; index < this.arbitragePairs.length; index++) {
      let arbitragePair = this.arbitragePairs[index];
      let isUpdate = false;

      if (
        arbitragePair.sellMarketDataContainer.symbol.GetUniqueKey() == uniqueKey
      ) {
        arbitragePair.sellMarketDataContainer = marketDataContainer;
        isUpdate = true;
      }

      if (
        arbitragePair.buyMarketDataContainer.symbol.GetUniqueKey() == uniqueKey
      ) {
        arbitragePair.buyMarketDataContainer = marketDataContainer;
        isUpdate = true;
      }

      if (
        arbitragePair.conversionSideMarketContainer &&
        arbitragePair.conversionSideMarketContainer.symbol.GetUniqueKey() ==
        uniqueKey
      ) {
        arbitragePair.conversionSideMarketContainer = marketDataContainer;
        isUpdate = true;
      }

      if (isUpdate) {
        arbitragePair.calculate();
        this.onArbitrageUpdate(); // Always update UI/data after calculation

        // Determine if this is a borrow-to-arbitrage opportunity that also qualifies for a market alert
        const isBorrowToArbitrageCandidate =
          arbitragePair.placeAutoBuyOrder && // Flag for borrow flow (using placeAutoBuyOrder as the indicator)
          arbitragePair.sellMarketDataContainer.symbol.tradeInterface === TradeInterface.GateIOApi && // Sell side is Gate.io
          arbitragePair.isMarketAlert && // Market alert is enabled for this pair
          arbitragePair.profitPerAtMarketPrice > arbitragePair.targetAlertAtMarket; // Profit condition met for market alert

        if (isBorrowToArbitrageCandidate) {
          // If it's a borrow-to-arbitrage candidate AND meets market alert conditions, add to borrow queue ONLY
          const isInQueue = this.borrowFlowQueue.some(pair => pair.getUniqueKey() === arbitragePair.getUniqueKey());
          const isCurrentlyProcessing = this.isBorrowFlowInProgress && (this.borrowFlowQueue[0]?.getUniqueKey() === arbitragePair.getUniqueKey());

          // If auto-queuing is enabled AND conditions are met, add to borrow queue
          if (this.enableAutoQueuingForBorrowFlow && !isInQueue && !isCurrentlyProcessing && this.hasSufficientFundsForBuy(arbitragePair)) {
            this.addToBorrowQueue(arbitragePair);
          } else if (!this.hasSufficientFundsForBuy(arbitragePair)) {
            HelperUtil.logWarn(`[ArbitrageService] Insufficient USDT balance on Bitrue for buy side of ${arbitragePair.pairName}. Skipping borrow queue.`);
          }

          // Always emit a sound alert if it's a borrow-to-arbitrage candidate and conditions are met
          if (this.hasSufficientFundsForBuy(arbitragePair)) {
            this.appService.appEvents.emit({
              MessageType: MessageTypes.ARBITRAGE_PROFIT_MARKET_SOUND_ALERT, // NEW: Sound alert only
              Data: arbitragePair,
            });
          }
          // IMPORTANT: DO NOT call this.raiseAlert(arbitragePair) here for borrow-to-arbitrage candidates.
          // This ensures ArbitrageAutoOrderService is NOT triggered for these pairs.
        } else {
          if (arbitragePair.placeAutoBuyOrder && arbitragePair.isMarketAlert && arbitragePair.profitPerAtMarketPrice > arbitragePair.targetAlertAtMarket) {
            this.raiseAlert(arbitragePair);
            this.appService.appEvents.emit({
              MessageType: MessageTypes.ARBITRAGE_PROFIT_MARKET_SOUND_ALERT,
              Data: arbitragePair,
            });
          }
        }
      }
    }
  }

  /**
   * Normalizes the order quantity according to exchange precision requirements
   * @param symbol The trading symbol containing precision information
   * @param quantity The original quantity to normalize
   * @returns The normalized quantity that adheres to exchange precision rules
   */
  private normalizeQuantity(symbol: ISymbol, quantity: number): number {
    // Get the appropriate precision for the quantity based on the exchange
    let precision: number;

    // Exchange-specific precision rules
    if (symbol.tradeInterface === TradeInterface.MEXCApi) {
      // MEXC uses baseAssetPrecision
      // The lotSize already contains this information from when the symbols were loaded
      precision = Math.log10(1 / symbol.lotSize);
    } else if (symbol.tradeInterface === TradeInterface.BiTrueApi) {
      // Bitrue uses specific step sizes defined in their filters
      // The lotSize already contains this information from when the symbols were loaded
      precision = Math.log10(1 / symbol.lotSize);
    } else {
      // Default to 4 decimal places if unknown
      precision = 4;
    }

    // Round to the appropriate number of decimal places
    const normalizedQuantity = parseFloat(quantity.toFixed(precision));

    console.log(`[ArbitrageService] Normalized quantity for ${symbol.token} from ${quantity} to ${normalizedQuantity} (precision: ${precision})`);

    return normalizedQuantity;
  }

  async placeLimitOrder(arbitragePair: ArbitragePair) {
    let arbitragePairClone = cloneDeep(arbitragePair);
    arbitragePairClone.magicNumber = arbitragePairClone.magicNumber || 't-' + HelperUtil.generateRandomAlphanumeric(27);

    this.arbitrageEvents.emit({
      MessageType: MessageTypes.ARBITRAGE_ORDER_EVENT,
      Data: arbitragePairClone,
    });

    // Normalize the sell quantity based on exchange precision requirements
    const symbol = arbitragePairClone.sellMarketDataContainer.symbol;
    const normalizedQuantity = this.normalizeQuantity(symbol, arbitragePairClone.sellQuantity);

    // Format the price according to the symbol's decimal place requirements
    const formattedPrice = parseFloat(
      arbitragePairClone.bestSellMarketDepthInfo.price.toFixed(
        arbitragePairClone.sellMarketDataContainer.symbol.decimalPlace
      )
    );

    await this.orderService.placeOrder(
      arbitragePairClone.sellMarketDataContainer.symbol,
      TransactionType.Sell,
      OrderType.Limit,
      formattedPrice,
      normalizedQuantity,
      arbitragePairClone.magicNumber,
      arbitragePair.placeOrderViaWeb
    );
  }

  async placeFullLimitOrder(arbitragePair: ArbitragePair) {
    let arbitragePairClone = cloneDeep(arbitragePair);
    arbitragePairClone.magicNumber = 't-' + HelperUtil.generateRandomAlphanumeric(27);

    this.arbitrageEvents.emit({
      MessageType: MessageTypes.ARBITRAGE_ORDER_EVENT,
      Data: arbitragePairClone,
    });

    let sellSideSymbol = arbitragePairClone.sellMarketDataContainer.symbol;
    let cryptoCoin = this.symbolManagerService.getCryptoCoin(
      sellSideSymbol.tradeInterface,
      sellSideSymbol.segment,
      (<SymbolCrypto>sellSideSymbol).baseSymbol
    );

    if (!cryptoCoin) {
      return;
    }

    let balance = this.orderService.getBalance(cryptoCoin);

    if (balance && parseInt(balance.free.toString()) >= 1) {
      await this.orderService.placeOrder(
        arbitragePairClone.sellMarketDataContainer.symbol,
        TransactionType.Sell,
        OrderType.Limit,
        parseFloat(
          arbitragePairClone.bestSellMarketDepthInfo.price.toFixed(
            arbitragePairClone.sellMarketDataContainer.symbol.decimalPlace
          )
        ),
        parseInt(balance.free.toString()),
        arbitragePairClone.magicNumber
      );
    }
  }

  async placeMarketOrder(arbitragePair: ArbitragePair) {
    let arbitragePairClone = cloneDeep(arbitragePair);

    this.arbitrageEvents.emit({
      MessageType: MessageTypes.ARBITRAGE_ORDER_EVENT,
      Data: arbitragePairClone,
    });

    // Normalize the sell quantity based on exchange precision requirements
    const symbol = arbitragePairClone.sellMarketDataContainer.symbol;
    const normalizedQuantity = this.normalizeQuantity(symbol, arbitragePairClone.sellQuantity);

    // Format the price according to the symbol's decimal place requirements
    const formattedPrice = parseFloat(
      arbitragePairClone.sellMarketPrice.toFixed(symbol.decimalPlace)
    );

    await this.orderService.placeOrder(
      arbitragePairClone.sellMarketDataContainer.symbol,
      TransactionType.Sell,
      OrderType.Limit,
      formattedPrice,
      normalizedQuantity,
      arbitragePairClone.magicNumber || 't-' + HelperUtil.generateRandomAlphanumeric(27),
      arbitragePair.placeOrderViaWeb
    );
  }

  async placeFullMarketOrder(arbitragePair: ArbitragePair) {
    let arbitragePairClone = cloneDeep(arbitragePair);
    arbitragePairClone.magicNumber = 't-' + HelperUtil.generateRandomAlphanumeric(27);

    this.arbitrageEvents.emit({
      MessageType: MessageTypes.ARBITRAGE_ORDER_EVENT,
      Data: arbitragePairClone,
    });

    let sellSideSymbol = arbitragePairClone.sellMarketDataContainer.symbol;
    let cryptoCoin = this.symbolManagerService.getCryptoCoin(
      sellSideSymbol.tradeInterface,
      sellSideSymbol.segment,
      (<SymbolCrypto>sellSideSymbol).baseSymbol
    );

    if (!cryptoCoin) {
      return;
    }

    let balance = this.orderService.getBalance(cryptoCoin);

    if (balance && parseInt(balance.free.toString()) >= 1) {
      // Normalize the quantity based on exchange precision requirements
      const quantity = parseInt(balance.free.toString());
      const normalizedQuantity = this.normalizeQuantity(sellSideSymbol, quantity);

      // Format the price according to the symbol's decimal place requirements
      const formattedPrice = parseFloat(
        arbitragePairClone.sellMarketPrice.toFixed(sellSideSymbol.decimalPlace)
      );

      await this.orderService.placeOrder(
        arbitragePairClone.sellMarketDataContainer.symbol,
        TransactionType.Sell,
        OrderType.Limit,
        formattedPrice,
        normalizedQuantity
      );
    }
  }

  async buyXRP(arbitragePair: ArbitragePair) {
    // let usdtCryptoCoin = this.symbolManagerService.getCryptoCoin(
    //   TradeInterface.BiTrueApi,
    //   Segment.BiTrue,
    //   'USDT'
    // );
    // if (!usdtCryptoCoin) {
    //   return;
    // }
    // let usdtBalance = this.orderService.getBalance(usdtCryptoCoin);
    // if (!usdtBalance) {
    //   return;
    // }
    // if (!arbitragePair.conversionSideMarketContainer) {
    //   return;
    // }
    // let conversionSymbol = this.symbolManagerService.getSymbol(
    //   arbitragePair.conversionSideMarketContainer.symbol.tradeInterface,
    //   arbitragePair.conversionSideMarketContainer.symbol.segment,
    //   arbitragePair.conversionSideMarketContainer.symbol.token
    // );
    // if (!conversionSymbol) {
    //   return;
    // }
    // if (usdtBalance.free > 20 && arbitragePair.conversionSymbolBuyPrice > 0) {
    //   let conversionSymbolPrice =
    //     arbitragePair.conversionSymbolBuyPrice +
    //     arbitragePair.conversionSideMarketContainer.symbol.tickSize;
    //   let quantity = parseInt(
    //     (usdtBalance.free / conversionSymbolPrice).toString()
    //   );
    //   if (quantity > 15) {
    //     await this.orderService.placeOrder(
    //       conversionSymbol,
    //       TransactionType.Buy,
    //       OrderType.Limit,
    //       parseFloat(conversionSymbolPrice.toFixed(4)),
    //       quantity
    //     );
    //   }
    // }
  }

  async sellXRP(arbitragePair: ArbitragePair) {
    if (!arbitragePair.conversionSideMarketContainer) {
      return;
    }

    let xrpCryptoCoin = this.symbolManagerService.getCryptoCoin(
      arbitragePair.conversionSideMarketContainer.symbol.tradeInterface,
      arbitragePair.conversionSideMarketContainer.symbol.segment,
      'XRP'
    );

    if (!xrpCryptoCoin) {
      return;
    }

    let xrpBalance = this.orderService.getBalance(xrpCryptoCoin);

    if (!xrpBalance) {
      return;
    }

    if (xrpBalance.free > 20) {
      let sellMarketValue =
        arbitragePair.sellMarketPrice * arbitragePair.sellQuantity;

      await this.orderService.placeOrder(
        arbitragePair.sellMarketDataContainer.symbol,
        TransactionType.Sell,
        OrderType.Limit,
        parseFloat(
          arbitragePair.conversionSymbolBuyPrice.toFixed(
            arbitragePair.conversionSideMarketContainer.symbol.decimalPlace
          )
        ),
        sellMarketValue
      );
    }
  }

  async crossBuy(arbitragePair: ArbitragePair) {
    HelperUtil.logInfo(`[ArbitrageService] Cross buy for ${arbitragePair.pairName}`);
    let buyCoin = this.symbolManagerService.getCryptoCoin(
      arbitragePair.buyMarketDataContainer.symbol.tradeInterface,
      arbitragePair.buyMarketDataContainer.symbol.segment,
      (<SymbolCrypto>arbitragePair.buyMarketDataContainer.symbol).baseSymbol
    );

    if (!buyCoin) {
      HelperUtil.logError(`[ArbitrageService] Buy coin not found for ${arbitragePair.pairName}`);
      return;
    }

    let buySymbol = this.symbolManagerService.getSymbol(
      arbitragePair.buyMarketDataContainer.symbol.tradeInterface,
      arbitragePair.buyMarketDataContainer.symbol.segment,
      arbitragePair.buyMarketDataContainer.symbol.token
    );

    if (!buySymbol) {
      HelperUtil.logError(`[ArbitrageService] Buy symbol not found for ${arbitragePair.pairName}`);
      return;
    }

    // Normalize the buy quantity based on exchange precision requirements
    const rawQuantity = arbitragePair.sellQuantity + arbitragePair.extraBuyQuantity;
    const normalizedQuantity = this.normalizeQuantity(buySymbol, rawQuantity);

    // Format the price according to the symbol's decimal place requirements
    const formattedPrice = parseFloat(
      arbitragePair.buyMarketPrice.toFixed(buySymbol.decimalPlace)
    );

    HelperUtil.logInfo(`[ArbitrageService] Placing buy order for ${arbitragePair.pairName} with quantity ${normalizedQuantity} and price ${formattedPrice}`);

    await this.orderService.placeOrder(
      buySymbol,
      TransactionType.Buy,
      OrderType.Limit,
      formattedPrice,
      normalizedQuantity,
      arbitragePair.magicNumber
    );
  }

  getAvailableBatches(arbitragePair: ArbitragePair): number {
    if (!arbitragePair.calculateSellQuantityValue || arbitragePair.calculateSellQuantityValue <= 0) {
      return 0;
    }

    const cryptoCoin = this.symbolManagerService.getCryptoCoin(
      arbitragePair.buyMarketDataContainer.symbol.tradeInterface,
      arbitragePair.buyMarketDataContainer.symbol.segment,
      'USDT'
    );

    if (!cryptoCoin) {
      return 0;
    }

    const balance = this.orderService.getBalance(cryptoCoin);
    if (!balance || balance.free <= 0) {
      return 0;
    }

    const batches = Math.floor(balance.free / arbitragePair.calculateSellQuantityValue);
    return batches >= 1 ? batches : 0;
  }

  getAvailableSellBatches(arbitragePair: ArbitragePair): number {
    if (!arbitragePair.sellQuantity || arbitragePair.sellQuantity <= 0) {
      return 0;
    }

    const cryptoCoin = this.symbolManagerService.getCryptoCoin(
      arbitragePair.sellMarketDataContainer.symbol.tradeInterface,
      arbitragePair.sellMarketDataContainer.symbol.segment,
      (<SymbolCrypto>arbitragePair.sellMarketDataContainer.symbol).baseSymbol
    );

    if (!cryptoCoin) {
      return 0;
    }

    const balance = this.orderService.getBalance(cryptoCoin);
    if (!balance || balance.free <= 0) {
      return 0;
    }

    const batches = Math.floor(balance.free / arbitragePair.sellQuantity);
    return batches >= 1 ? batches : 0;
  }

  private hasSufficientFundsForBuy(arbitragePair: ArbitragePair): boolean {
    const availableBatches = this.getAvailableBatches(arbitragePair);
    return availableBatches >= 1;
  }

  /**
   * Manually initiates the borrow-to-arbitrage flow for a given arbitrage pair,
   * bypassing the initial loan ratio check for faster execution.
   * This method will proceed directly to placing the collateral loan and trade orders
   * if no other borrow flow is currently in progress.
   * @param arbitragePair The ArbitragePair to process.
   */
  async performManualBorrowToArbitrage(arbitragePair: ArbitragePair) {
    if (this.isBorrowFlowInProgress) {
      HelperUtil.logWarn(`[ArbitrageService] Another borrow-to-arbitrage flow is already in progress. Skipping manual trigger for ${arbitragePair.pairName}.`);
      return;
    }

    this.isBorrowFlowInProgress = true;
    try {
      HelperUtil.logInfo(`[ArbitrageService] Manually executing borrow-to-arbitrage for: ${arbitragePair.pairName} (bypassing loan ratio check)`);

      // 1. Determine initial sellQuantity
      const initialSellQuantity = arbitragePair.sellQuantity;
      if (!initialSellQuantity || initialSellQuantity <= 0) {
        HelperUtil.logWarn('[ArbitrageService] Initial sell quantity is invalid or zero for', arbitragePair.pairName);
        return;
      }

      // 2. Calculate required borrow capability with a 5% buffer
      const requiredBorrowCapability = initialSellQuantity * 1.05;
      HelperUtil.logInfo(`[ArbitrageService] Required borrow capability for ${arbitragePair.pairName}: ${requiredBorrowCapability}`);

      // --- Skipping Gate.io loanRatio check as per user request for manual flow ---
      // We will use a default LTV and assume borrowability.
      const borrowCurrency = (<SymbolCrypto>arbitragePair.sellMarketDataContainer.symbol).baseSymbol;
      const collateralCurrency = 'USDT'; // Based on current implementation in executeBorrowToArbitrage

      HelperUtil.logWarn(`[ArbitrageService] Skipping Gate.io loanRatio check for manual flow. Using DEFAULT_LTV: ${DEFAULT_LTV}.`);

      // 4a. Immediately re-run arbitragePair.calculate() to get the most current data
      arbitragePair.calculate();
      HelperUtil.logInfo(`[ArbitrageService] Re-calculated arbitrage pair for latest market data: ${arbitragePair.pairName}`);

      // 4b. Perform a final profitability check
      if (arbitragePair.profitPerAtMarketPrice <= arbitragePair.targetAlertAtMarket) {
        HelperUtil.logWarn(`[ArbitrageService] Opportunity no longer profitable after re-calculation for ${arbitragePair.pairName}`);
        return;
      }
      HelperUtil.logInfo(`[ArbitrageService] Final profitability check passed for ${arbitragePair.pairName}. Profit: ${arbitragePair.profitPerAtMarketPrice}`);

      // 4b. Re-check Bitrue buy side funds before placing loan
      if (!this.hasSufficientFundsForBuy(arbitragePair)) {
        HelperUtil.logWarn(`[ArbitrageService] Insufficient USDT balance on Bitrue for buy side of ${arbitragePair.pairName} during final check. Skipping loan placement.`);
        return;
      }
      HelperUtil.logInfo(`[ArbitrageService] Final Bitrue funds check passed for ${arbitragePair.pairName}.`);

      // 4c. Calculate required USDT vs Borrow collateral ratio using DEFAULT_LTV
      const borrowCurrencySymbolName = (<SymbolCrypto>arbitragePair.sellMarketDataContainer.symbol).baseSymbol;
      const collateralCurrencySymbol = this.symbolManagerService.getSymbol(TradeInterface.GateIOApi, Segment.GateIO, borrowCurrency + collateralCurrency);

      if (!collateralCurrencySymbol) {
        HelperUtil.logError(`[ArbitrageService] Could not find collateral currency symbol for ${borrowCurrency + collateralCurrency}`);
        return;
      }

      let borrowCurrencyVsCollateralPrice = 0;
      const directPair = `${borrowCurrencySymbolName}${collateralCurrency}`;
      const borrowCurrencyUsdtMarketData = this.marketDataService.getMarketDataContainer(TradeInterface.GateIOApi, Segment.GateIO, directPair);

      if (borrowCurrencyUsdtMarketData) {
        borrowCurrencyVsCollateralPrice = borrowCurrencyUsdtMarketData.marketDepths.bids[0]?.price || 0; // Use best bid for conversion
      }

      if (borrowCurrencyVsCollateralPrice === 0) {
        HelperUtil.logError(`[ArbitrageService] Could not fetch direct market price for ${directPair} from MarketDataService.`);
        return;
      }
      HelperUtil.logInfo(`[ArbitrageService] Direct market price for ${borrowCurrencySymbolName}/${collateralCurrency} from MarketDataService: ${borrowCurrencyVsCollateralPrice}`);

      // Use the DEFAULT_LTV for collateral calculation
      const requiredCollateral = (requiredBorrowCapability * borrowCurrencyVsCollateralPrice) / DEFAULT_LTV;

      HelperUtil.logInfo(`[ArbitrageService] Calculated required collateral (using DEFAULT_LTV ${DEFAULT_LTV}): ${requiredCollateral}`);

      let body = {
        collateralAmount: requiredCollateral.toFixed(collateralCurrencySymbol.decimalPlace),
        collateralCurrency: collateralCurrency,
        borrowAmount: requiredBorrowCapability.toFixed(arbitragePair.sellMarketDataContainer.symbol.decimalPlace),
        borrowCurrency: borrowCurrencySymbolName
      };

      HelperUtil.logInfo(`[ArbitrageService] placeMultiCollateralLoan body: ` + JSON.stringify(body));

      // 4c. Call gateioApiInteractiveService.placeMultiCollateralLoan()
      const loanOrderId = await this.gateioApiInteractiveService.placeMultiCollateralLoan(body.borrowAmount, body.borrowCurrency, [{ currency: body.collateralCurrency, amount: body.collateralAmount }]);

      if (!loanOrderId) {
        HelperUtil.logError(`[ArbitrageService] Failed to place collateral loan for ${arbitragePair.pairName}`);
        return;
      }

      HelperUtil.logInfo(`[ArbitrageService] Successfully placed collateral loan. Order ID: ${loanOrderId}`);

      // 4d. Upon successful borrowing, immediately proceed to place the sell order on GateIO and the buy order on Bitrue.
      let gateioSellOrderSuccess = false;
      try {
        // Place sell order on Gate.io
        this.placeMarketOrder(arbitragePair); // Assuming placeMarketOrder for immediate execution
        gateioSellOrderSuccess = true;
        HelperUtil.logInfo(`[ArbitrageService] Gate.io sell order placed for ${arbitragePair.pairName}`);

        HelperUtil.logInfo(`[ArbitrageService] Bitrue buy order placing started for ${arbitragePair.pairName}`);
        // Place buy order on Bitrue
        this.crossBuy(arbitragePair); // Assuming crossBuy for Bitrue
        HelperUtil.logInfo(`[ArbitrageService] Bitrue buy order placed for ${arbitragePair.pairName}`);
      } catch (tradeError: any) {
        HelperUtil.logError(`[ArbitrageService] Error placing trade orders for ${arbitragePair.pairName} after successful loan.`, tradeError);
        HelperUtil.logError(`[ArbitrageService] Error placing trade orders for ${arbitragePair.pairName} after successful loan.`, tradeError.message);

        // TODO: Implement critical failure mitigation (half-executed arbitrage) as per requirements.
        // The commented out block in executeBorrowToArbitrage would go here.
        throw tradeError; // Re-throw to be caught by the main catch block
      }

    } catch (error: any) {
      HelperUtil.logError(`[ArbitrageService] Error in manual borrow-to-arbitrage flow for ${arbitragePair.pairName}`, error.message);
    } finally {
      this.isBorrowFlowInProgress = false;
      this.processBorrowQueue(); // Release lock and check for any remaining items in the queue
    }
  }
}
