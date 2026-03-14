# New Arbitrage Flow Requirements: Borrow-to-Arbitrage with Gate.io

## Overview
This document outlines the requirements and task list for implementing a new arbitrage order flow. This flow aims to capitalize on arbitrage opportunities even when the selling-side exchange (Gate.io) does not hold the required asset, by leveraging Gate.io's borrowing facilities against XRP collateral. The buying-side exchange (Bitrue) will use existing USDT balance to purchase the asset.

## Core Principles
*   **Gate.io as Fixed Sell-Side Exchange:** Assets will be sold on Gate.io after being borrowed.
*   **Bitrue as Buy-Side Exchange:** The same asset sold on Gate.io will be bought on Bitrue using available USDT.
*   **Borrowing against XRP:** Gate.io will facilitate borrowing the required asset using XRP as collateral.
*   **Queued Processing:** Only one borrow-to-arbitrage order can be in process at any given time due to limited XRP collateral.
*   **Profitability Re-check:** A final profitability check will be performed just before placing arbitrage orders to ensure the opportunity is still valid.
*   **Error Handling and Reversal:** Mechanisms for handling failed orders (borrow or trade) and potentially canceling associated orders will be put in place.

## Task List: New Arbitrage Flow (Borrow-to-Arbitrage)

### Phase 1: Core Logic and State Management in `ArbitrageService`

*   **Task 1.1: State Management for Borrow-to-Arbitrage Flow**
    *   **Description:** Introduce new properties in `ArbitrageService` to manage the state of the borrow-to-arbitrage process. This will prevent multiple borrow operations from running simultaneously.
    *   **Implementation Details:**
        *   Add `isBorrowFlowInProgress: boolean` to track if a borrow operation is active.
        *   Add `borrowFlowQueue: ArbitragePair[]` to hold arbitrage opportunities waiting for the borrow process.
    *   **Status:** `Completed`

*   **Task 1.2: Implement Queuing and Prioritization Logic**
    *   **Description:** Create a mechanism to add profitable arbitrage opportunities to a queue and process them one by one, prioritizing the most profitable ones.
    *   **Implementation Details:**
        *   Create a new method `addToBorrowQueue(arbitragePair: ArbitragePair)`.
        *   Inside `onMarketData`, when a profitable opportunity with `autoOrder` enabled is found, instead of placing an order directly, call `addToBorrowQueue`.
        *   Create a method `processBorrowQueue()` that sorts the queue by `profitPerAtMarketPrice` (descending) and processes the top item if `isBorrowFlowInProgress` is false.
    *   **Status:** `Completed`

*   **Task 1.3: Develop the Main Borrow-to-Arbitrage Workflow**
    *   **Description:** Create a new async method in `ArbitrageService` that orchestrates the entire borrow-to-arbitrage flow for a given `ArbitragePair`.
    *   **Implementation Details:**
        *   Create `async executeBorrowToArbitrage(arbitragePair: ArbitragePair)`.
        *   This method will set `isBorrowFlowInProgress = true` at the start and `false` at the end (in a `finally` block).
        *   It will call the Gate.io service to check the loan ratio, borrow the asset, re-verify profitability, and then place the buy/sell orders.
        *   After completion (success or failure), it should call `processBorrowQueue()` to check for the next item.
    *   **Status:** `Completed`

### Phase 2: Gate.io API Integration

*   **Task 2.1: Implement `placeCollateralLoan` Method** (Revised)
    *   **Description:** Create a new method in `GateIOApiInteractiveService` to place a collateral loan order.
    *   **Implementation Details:**
        *   This will be an `async` method: `placeCollateralLoan(collateralAmount: string, collateralCurrency: string, borrowAmount: string, borrowCurrency: string)`.
        *   It will make a `POST` request to the `/api/v4/loan/collateral/orders` endpoint.
        *   It needs to handle API success and error responses, returning the `order_id` on success.
    *   **Status:** `Completed`

*   **Task 2.2: Enhance `loanRatio` Method (if needed)**
    *   **Description:** Review the existing `loanRatio` method in `GateIOApiInteractiveService` to ensure it returns the necessary data to decide if a borrow is possible.
    *   **Implementation Details:**
        *   The current implementation already calls the correct endpoint (`/api/v4/loan/collateral/ltv`).
        *   Ensure it returns a clear data structure that can be easily used by `ArbitrageService`. It should probably return the `max_borrowable_amount` for the borrow currency.
    *   **Status:** `Completed`

### Phase 3: Integrating the Flow

*   **Task 3.1: Modify `onMarketData` to Trigger the New Flow**
    *   **Description:** Update the `onMarketData` method in `arbitrage.service.ts` to divert eligible arbitrage pairs to the new borrow queue.
    *   **Implementation Details:**
        *   Inside the `if (isUpdate)` block, add a condition: if `arbitragePair.autoOrder` is true and the profit condition is met, call `addToBorrowQueue(arbitragePair)` instead of placing an order directly.
    *   **Status:** `Completed`

*   **Task 3.2: Implement the Orchestration Logic in `executeBorrowToArbitrage`** (Revised)
    *   **Description:** Build out the step-by-step logic within the `executeBorrowToArbitrage` method, incorporating a safety buffer for the borrow check.
    *   **Implementation Details:**
        1.  From the `arbitragePair` passed to the function, determine the initial `sellQuantity`.
        2.  Calculate the required borrow capability with a 5% buffer: `const requiredBorrowCapability = arbitragePair.sellQuantity * 1.05;`
        3.  Call `gateioApiInteractiveService.loanRatio()` to verify that an amount equal to or greater than `requiredBorrowCapability` can be borrowed against the XRP collateral.
        4.  If the loan ratio check passes:
            a.  Immediately re-run `arbitragePair.calculate()` to get the most current `sellQuantity` and `profitPerAtMarketPrice` based on the very latest market data.
            b.  Perform a final profitability check to ensure the opportunity is still valid against your target threshold.
            c.  If it is still profitable, calculate the required XRP collateral and call `gateioApiInteractiveService.placeCollateralLoan()` with the correct parameters.
            d.  Upon successful borrowing, immediately proceed to place the sell order on GateIO and the buy order on Bitrue.
        5.  Implement robust error handling for each sub-step. If any check fails (loan ratio, final profitability) or an API call fails (borrow, place order), the process for this pair must be terminated cleanly, the queue lock released, and the failure logged.
    *   **Status:** `Completed`

*   **Task 3.3: Repayment Strategy (Future Task)**
    *   **Description:** Plan for how the borrowed assets will be repaid. This is a critical part of the lifecycle but can be a separate feature enhancement.
    *   **Implementation Details:**
        *   This would likely involve transferring the purchased coins from Bitrue to Gate.io and then using them to repay the loan.
        *   This will require new methods in `gateio-api-interactive.service.ts` for loan repayment.
    *   **Status:** `Planned` (for future implementation)

## Edge Case Considerations

To ensure the robustness of the borrow-to-arbitrage flow, the following edge cases must be handled during implementation:

1.  **Race Conditions in the Queue:**
    *   **Scenario:** Rapid market fluctuations could cause the same arbitrage pair to be added to the `borrowFlowQueue` multiple times before processing.
    *   **Mitigation:** The `addToBorrowQueue` method should be idempotent. It must check if a pair already exists in the queue. If so, it should update the existing entry with the latest data rather than adding a duplicate.
    *   **Status:** `Completed`

2.  **Collateral Calculation Logic:**
    *   **Scenario:** The logic to determine the `collateral_amount` for the loan needs to be clearly defined.
    *   **Mitigation:** The implementation of `executeBorrowToArbitrage` must include explicit steps to:
        a.  Use the LTV ratio from the `loanRatio` API call.
        b.  Fetch the current market price of the borrowed asset against XRP (e.g., `QNT/XRP`). This may require a separate price check.
        c.  Calculate the precise `collateral_amount` of XRP needed to secure the loan.
    *   **Status:** `Completed`

3.  **Critical Failure: Half-Executed Arbitrage:**
    *   **Scenario:** The loan is secured and the sell order on Gate.io is filled, but the corresponding buy order on Bitrue fails. This leaves an unhedged, open position.
    *   **Mitigation:** A robust recovery mechanism is required.
        a.  Wrap the sell (Gate.io) and buy (Bitrue) order placements in a `try/catch` block.
        b.  If the Bitrue buy order fails, the `catch` block must immediately trigger a market *buy* order on Gate.io for the same quantity that was sold. This neutralizes the position to prevent losses from market movement.
        c.  A high-priority alert should be logged for manual intervention to handle the loan repayment.

4.  **State Persistence (Future Enhancement):**
    *   **Scenario:** An application crash or restart could wipe the in-memory queue and state flags, potentially interrupting a live borrow flow.
    *   **Mitigation:** For a more resilient implementation, the state of the borrow flow should be persisted to local storage at critical steps (e.g., after a loan is secured). On startup, the application can check for and report on any interrupted flows.
