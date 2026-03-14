
import { Injectable } from '@angular/core';
import { TradeInterface } from '../helpers/enums';
import { WithdrawConfig, WithdrawCoinConfig } from '../config/withdraw-config';

@Injectable({
    providedIn: 'root'
})
export class WithdrawConfigService {

    private _withdrawConfig: WithdrawConfig;

    constructor() {
        this._withdrawConfig = new WithdrawConfig();
        this._withdrawConfig.GateIO = {
            USDT: {
                chain: 'TRX',
                address: 'TKHidyeHJsMjW2mqhtCeqD3HBy2FUVTYDZ',
                withdrawFee: 0,
                enableWithdraw: false,
                enableDeposit: false,
                minWithdraw: 0,
                maxWithdraw: 0,
            }
        };
        this._withdrawConfig.BiTrueApi = {
            USDT: {
                chain: 'TRX',
                address: 'TXk4UxurR4HiA4rFHHBG2XQcxYRuZFKHMs',
                withdrawFee: 0,
                enableWithdraw: false,
                enableDeposit: false,
                minWithdraw: 0,
                maxWithdraw: 0,
            }
        };
    }

    getWithdrawConfig(tradeInterface: TradeInterface, coin: string): WithdrawCoinConfig | undefined {
        const config = this._withdrawConfig[tradeInterface as unknown as keyof WithdrawConfig];
        if (config) {
            return config[coin.toUpperCase()];
        }
        return undefined;
    }
}

