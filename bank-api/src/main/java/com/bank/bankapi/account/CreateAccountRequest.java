package com.bank.bankapi.account;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record CreateAccountRequest(
        Long customerId,

        @NotBlank
        @Pattern(regexp = "SAVINGS|CHECKING")
        String accountType,

        @NotBlank
        @Pattern(regexp = "[A-Z]{3}")
        String currency
) {}