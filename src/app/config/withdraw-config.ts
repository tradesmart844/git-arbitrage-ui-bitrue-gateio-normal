
export class WithdrawConfig {
    GateIO?: { [key: string]: WithdrawCoinConfig };
    BiTrueApi?: { [key: string]: WithdrawCoinConfig };

    constructor() {
    }
}

export class WithdrawCoinConfig {
    chain: string;
    address: string;
    withdrawFee: number;
    enableWithdraw: boolean;
    enableDeposit: boolean;
    minWithdraw: number;
    maxWithdraw: number;

    constructor(
        chain: string,
        address: string,
        withdrawFee: number,
        enableWithdraw: boolean,
        enableDeposit: boolean,
        minWithdraw: number,
        maxWithdraw: number
    ) {
        this.chain = chain;
        this.address = address;
        this.withdrawFee = withdrawFee;
        this.enableWithdraw = enableWithdraw;
        this.enableDeposit = enableDeposit;
        this.minWithdraw = minWithdraw;
        this.maxWithdraw = maxWithdraw;
    }
}
