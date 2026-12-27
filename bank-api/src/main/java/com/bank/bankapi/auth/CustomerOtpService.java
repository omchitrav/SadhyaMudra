package com.bank.bankapi.auth;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class CustomerOtpService {

    private static final Duration CHALLENGE_TTL = Duration.ofMinutes(10);
    private static final Duration OTP_TTL = Duration.ofMinutes(5);
    private static final int MAX_ATTEMPTS = 5;

    private final PasswordEncoder passwordEncoder;
    private final SecureRandom random = new SecureRandom();
    // Use Redis or a DB table in multi-instance production deployments.
    private final Map<String, Challenge> challenges = new ConcurrentHashMap<>();

    public CustomerOtpService(PasswordEncoder passwordEncoder) {
        this.passwordEncoder = passwordEncoder;
    }

    public static final class Challenge {
        public final Long customerId;
        public final String username;
        public final String fullName;
        public final String phoneNumber;
        public final Instant expiresAt;
        public String otpHash;
        public Instant otpExpiresAt;
        public int attempts;

        Challenge(Long customerId, String username, String fullName, String phoneNumber) {
            this.customerId = customerId;
            this.username = username;
            this.fullName = fullName;
            this.phoneNumber = phoneNumber;
            this.expiresAt = Instant.now().plus(CHALLENGE_TTL);
        }
    }

    public record CreatedChallenge(String challengeId, String maskedPhone) {}

    public CreatedChallenge createChallenge(
            Long customerId, String username, String fullName, String phoneNumber) {
        String id = UUID.randomUUID().toString();
        challenges.put(id, new Challenge(customerId, username, fullName, phoneNumber));
        return new CreatedChallenge(id, maskPhone(phoneNumber));
    }

    public Challenge getValidChallenge(String challengeId) {
        if (challengeId == null) return null;
        Challenge challenge = challenges.get(challengeId);
        if (challenge == null || Instant.now().isAfter(challenge.expiresAt)) {
            challenges.remove(challengeId);
            return null;
        }
        return challenge;
    }

    public String issueOtp(Challenge challenge) {
        String code = String.format("%06d", random.nextInt(1_000_000));
        challenge.otpHash = passwordEncoder.encode(code);
        challenge.otpExpiresAt = Instant.now().plus(OTP_TTL);
        challenge.attempts = 0;

        // TODO: replace with SMS gateway (MSG91 / Twilio / SNS) in production.
        System.out.println("[DEV OTP] Customer " + challenge.username
                + " (" + maskPhone(challenge.phoneNumber) + "): " + code);
        return code;
    }

    public boolean verifyOtp(String challengeId, String otp) {
        Challenge challenge = getValidChallenge(challengeId);
        if (challenge == null || challenge.otpHash == null) return false;

        if (Instant.now().isAfter(challenge.otpExpiresAt)) {
            challenges.remove(challengeId);
            return false;
        }

        challenge.attempts++;
        if (challenge.attempts > MAX_ATTEMPTS) {
            challenges.remove(challengeId);
            return false;
        }

        boolean matches = otp != null && passwordEncoder.matches(otp, challenge.otpHash);
        if (matches) {
            challenges.remove(challengeId); // single-use
        }
        return matches;
    }

    public int getOtpTtlSeconds() {
        return (int) OTP_TTL.toSeconds();
    }

    public static String maskPhone(String phone) {
        if (phone == null || phone.length() < 4) return "••••";
        return "•".repeat(phone.length() - 4) + phone.substring(phone.length() - 4);
    }
}