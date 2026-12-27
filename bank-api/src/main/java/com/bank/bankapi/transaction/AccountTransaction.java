package com.bank.bankapi.transaction;

import java.math.BigDecimal;
import java.time.Instant;

import com.bank.bankapi.account.Account;

import jakarta.persistence.*;

@Entity
@Table(name = "account_transactions")
public class AccountTransaction {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "account_id", nullable = false)
	private Account account;

	@Column(nullable = false, length = 20)
	private String type; // DEPOSIT or WITHDRAWAL

	@Column(nullable = false, precision = 19, scale = 2)
	private BigDecimal amount;

	@Column(nullable = false, precision = 19, scale = 2)
	private BigDecimal balanceAfter;

	@Column(nullable = false)
	private Instant createdAt = Instant.now();

	@Column(length = 36)
	private String transferReference;

	protected AccountTransaction() {
	}

	public AccountTransaction(Account account, String type, BigDecimal amount, BigDecimal balanceAfter,
			String transferRefernce) {
		this.account = account;
		this.type = type;
		this.amount = amount;
		this.balanceAfter = balanceAfter;
		this.transferReference = transferRefernce;

	}

	public Long getId() {
		return id;
	}

	public Long getAccountId() {
		return account.getId();
	}

	public String getType() {
		return type;
	}

	public BigDecimal getAmount() {
		return amount;
	}

	public BigDecimal getBalanceAfter() {
		return balanceAfter;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}
	public String getTransferReference() {
	    return transferReference;
	}
}