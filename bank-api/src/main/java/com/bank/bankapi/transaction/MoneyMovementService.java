package com.bank.bankapi.transaction;

import java.math.BigDecimal;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.bank.bankapi.account.Account;
import com.bank.bankapi.account.AccountRepository;

@Service
public class MoneyMovementService {

	private final AccountRepository accounts;
	private final AccountTransactionRepository transactions;

	public MoneyMovementService(AccountRepository accounts, AccountTransactionRepository transactions) {
		this.accounts = accounts;
		this.transactions = transactions;
	}

	@Transactional
	public AccountTransaction moveMoney(Long accountId, BigDecimal amount, String type) {
		if (!type.equals("DEPOSIT") && !type.equals("WITHDRAWAL")) {
			throw new IllegalArgumentException("Type must be DEPOSIT or WITHDRAWAL");
		}

		Account account = accounts.findById(accountId)
				.orElseThrow(() -> new IllegalArgumentException("Account not found"));

		boolean isDeposit = type.equals("DEPOSIT");
		account.applyBalanceChange(amount, isDeposit);

		AccountTransaction transaction = new AccountTransaction(account, type, amount, account.getBalance(), null);

		return transactions.save(transaction);
	}

	@Transactional
	public AccountTransaction transfer(
	        Long sourceAccountId,
	        Long destinationAccountId,
	        BigDecimal amount) {

	    if (sourceAccountId.equals(destinationAccountId)) {
	        throw new IllegalArgumentException("Source and destination accounts must differ");
	    }

	    Account source = accounts.findById(sourceAccountId)
	            .orElseThrow(() -> new IllegalArgumentException("Source account not found"));

	    Account destination = accounts.findById(destinationAccountId)
	            .orElseThrow(() -> new IllegalArgumentException("Destination account not found"));

	    if (!source.getCurrency().equals(destination.getCurrency())) {
	        throw new IllegalArgumentException("Accounts must use the same currency");
	    }

	    source.applyBalanceChange(amount, false);
	    destination.applyBalanceChange(amount, true);

	    String reference = java.util.UUID.randomUUID().toString();

	    AccountTransaction debit = transactions.save(new AccountTransaction(
	            source, "TRANSFER_OUT", amount, source.getBalance(), reference));

	    transactions.save(new AccountTransaction(
	            destination, "TRANSFER_IN", amount, destination.getBalance(), reference));

	    return debit;
	}
}

