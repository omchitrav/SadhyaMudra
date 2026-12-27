package com.bank.bankapi.account;

import java.math.BigDecimal;
import java.time.Instant;

import com.bank.bankapi.customer.Customer;

import jakarta.persistence.*;

@Entity
@Table(name = "accounts")
public class Account {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, unique = true, length = 20)
	private String accountNumber;

	@Column(nullable = false, length = 20)
	private String accountType;

	@Column(nullable = false, length = 3)
	private String currency;

	@Column(nullable = false, precision = 19, scale = 2)
	private BigDecimal balance = BigDecimal.ZERO;

	@Column(nullable = false, length = 20)
	private String status = "ACTIVE";

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "customer_id", nullable = false)
	private Customer customer;

	@Column(nullable = false)
	private Instant createdAt = Instant.now();

	protected Account() {
	}

	public Account(String accountNumber, String accountType, String currency, Customer customer) {
		this.accountNumber = accountNumber;
		this.accountType = accountType;
		this.currency = currency;
		this.customer = customer;
	}

	public Long getId() {
		return id;
	}

	public String getAccountNumber() {
		return accountNumber;
	}

	public String getAccountType() {
		return accountType;
	}

	public String getCurrency() {
		return currency;
	}

	public BigDecimal getBalance() {
		return balance;
	}

	public String getStatus() {
		return status;
	}

	public Long getCustomerId() {
		return customer.getId();
	}

	public Instant getCreatedAt() {
		return createdAt;
	}
	
	public void applyBalanceChange(BigDecimal amount, boolean isDeposit) {
	    if (amount == null || amount.signum() <= 0) {
	        throw new IllegalArgumentException("Amount must be greater than zero");
	    }

	    if (isDeposit) {
	        this.balance = this.balance.add(amount);
	    } else {
	        if (this.balance.compareTo(amount) < 0) {
	            throw new IllegalArgumentException("Insufficient funds");
	        }
	        this.balance = this.balance.subtract(amount);
	    }
	}
}