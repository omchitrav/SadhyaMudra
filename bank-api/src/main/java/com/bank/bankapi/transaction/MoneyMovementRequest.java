package com.bank.bankapi.transaction;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

public record MoneyMovementRequest(
        @NotNull @DecimalMin("0.01") BigDecimal amount
) {}