package com.bank.bankapi.auth;

import com.bank.bankapi.customer.Customer;
import com.bank.bankapi.customer.CustomerRepository;
import com.bank.bankapi.staff.StaffUser;
import com.bank.bankapi.staff.StaffUserRepository;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final CustomerRepository customers;
    private final StaffUserRepository staffUsers;
    private final CustomerOtpService otpService;
    private final PasswordEncoder passwordEncoder;
    private final SecurityContextRepository contextRepository;
    private final String bootstrapAdminUsername;
    private final String bootstrapAdminPasswordHash;

    public AuthController(
            CustomerRepository customers,
            StaffUserRepository staffUsers,
            CustomerOtpService otpService,
            PasswordEncoder passwordEncoder,
            SecurityContextRepository contextRepository,
            @Value("${app.security.admin.username}") String bootstrapAdminUsername,
            @Value("${app.security.admin.password}") String bootstrapAdminPassword) {
        this.customers = customers;
        this.staffUsers = staffUsers;
        this.otpService = otpService;
        this.passwordEncoder = passwordEncoder;
        this.contextRepository = contextRepository;
        this.bootstrapAdminUsername = bootstrapAdminUsername;
        this.bootstrapAdminPasswordHash = passwordEncoder.encode(bootstrapAdminPassword);
    }

    public record LoginRequest(String loginType, String identifier, String password) {}
    public record CustomerStartRequest(String username, String password) {}
    public record SendOtpRequest(String challengeId, String phoneNumber) {}
    public record VerifyOtpRequest(String challengeId, String otp) {}
    public record SessionResponse(String username, String displayName, String role) {}

    private void saveSession(
            String principal,
            String role,
            HttpServletRequest request,
            HttpServletResponse response) {
        Authentication auth = new UsernamePasswordAuthenticationToken(
                principal,
                null,
                List.of(new SimpleGrantedAuthority("ROLE_" + role))
        );

        request.getSession(true);
        request.changeSessionId();

        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(auth);
        SecurityContextHolder.setContext(context);
        contextRepository.saveContext(context, request, response);
    }

    @PostMapping("/customer/start")
    public ResponseEntity<?> startCustomerLogin(@RequestBody CustomerStartRequest body) {
        if (body.username() == null || body.password() == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Invalid username or password"));
        }

        Customer customer = customers.findByUsername(body.username().trim().toLowerCase())
                .orElse(null);

        if (customer == null
                || !customer.isEnabled()
                || customer.getPasswordHash() == null
                || !passwordEncoder.matches(body.password(), customer.getPasswordHash())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Invalid username or password"));
        }

        if (customer.getPhoneNumber() == null || customer.getPhoneNumber().isBlank()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", "No registered phone number on this account. Contact your branch."));
        }

        var challenge = otpService.createChallenge(
                customer.getId(),
                customer.getUsername(),
                customer.getFullName(),
                customer.getPhoneNumber()
        );
        return ResponseEntity.ok(Map.of(
                "challengeId", challenge.challengeId(),
                "maskedPhone", challenge.maskedPhone()
        ));
    }

    @PostMapping("/customer/send-otp")
    public ResponseEntity<?> sendCustomerOtp(@RequestBody SendOtpRequest body) {
        var challenge = otpService.getValidChallenge(body.challengeId());
        if (challenge == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Login session expired. Please start again."));
        }

        String submittedPhone = body.phoneNumber() == null
                ? ""
                : body.phoneNumber().replaceAll("\\D", "");

        if (!challenge.phoneNumber.equals(submittedPhone)) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", "Phone number does not match our records."));
        }

        otpService.issueOtp(challenge);
        return ResponseEntity.ok(Map.of(
                "message", "OTP sent to " + CustomerOtpService.maskPhone(challenge.phoneNumber) + ".",
                "expiresInSeconds", otpService.getOtpTtlSeconds()
        ));
    }

    @PostMapping("/customer/verify-otp")
    public ResponseEntity<?> verifyCustomerOtp(
            @RequestBody VerifyOtpRequest body,
            HttpServletRequest request,
            HttpServletResponse response) {
        var challenge = otpService.getValidChallenge(body.challengeId());
        if (challenge == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "OTP session expired. Please start again."));
        }

        String cleanedOtp = body.otp() == null ? "" : body.otp().replaceAll("\\D", "");
        if (!otpService.verifyOtp(body.challengeId(), cleanedOtp)) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", "Invalid or expired OTP."));
        }

        saveSession(challenge.username, "CUSTOMER", request, response);
        return ResponseEntity.ok(new SessionResponse(
                challenge.username,
                challenge.fullName,
                "CUSTOMER"
        ));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(
            @RequestBody LoginRequest body,
            HttpServletRequest request,
            HttpServletResponse response) {
        if (body.identifier() == null || body.password() == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Invalid username or password"));
        }

        String username = body.identifier().trim().toLowerCase();

        StaffUser staff = staffUsers.findByUsernameIgnoreCase(username).orElse(null);
        if (staff != null) {
            if (!staff.isEnabled()
                    || !passwordEncoder.matches(body.password(), staff.getPasswordHash())) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("error", "Invalid username or password"));
            }

            String role = "ADMIN".equalsIgnoreCase(staff.getRole()) ? "ADMIN" : "STAFF";
            saveSession(staff.getUsername(), role, request, response);
            return ResponseEntity.ok(new SessionResponse(
                    staff.getUsername(),
                    staff.getFullName(),
                    role
            ));
        }

        if (username.equalsIgnoreCase(bootstrapAdminUsername)
                && passwordEncoder.matches(body.password(), bootstrapAdminPasswordHash)) {
            saveSession(bootstrapAdminUsername, "ADMIN", request, response);
            return ResponseEntity.ok(new SessionResponse(
                    bootstrapAdminUsername,
                    "Administrator",
                    "ADMIN"
            ));
        }

        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of("error", "Invalid username or password"));
    }

    @GetMapping("/me")
    public SessionResponse me(Authentication authentication) {
        String key = authentication.getName();
        boolean isAdmin = authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        boolean isStaff = authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_STAFF".equals(a.getAuthority()));

        if (isAdmin) {
            String displayName = staffUsers.findByUsernameIgnoreCase(key)
                    .map(StaffUser::getFullName)
                    .orElse("Administrator");
            return new SessionResponse(key, displayName, "ADMIN");
        }

        if (isStaff) {
            String displayName = staffUsers.findByUsernameIgnoreCase(key)
                    .map(StaffUser::getFullName)
                    .orElse(key);
            return new SessionResponse(key, displayName, "STAFF");
        }

        String displayName = customers.findByUsername(key)
                .map(Customer::getFullName)
                .orElse(key);
        return new SessionResponse(key, displayName, "CUSTOMER");
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            Authentication authentication,
            HttpServletRequest request,
            HttpServletResponse response) {
        new SecurityContextLogoutHandler().logout(request, response, authentication);

        Cookie cookie = new Cookie("JSESSIONID", "");
        cookie.setPath("/");
        cookie.setHttpOnly(true);
        cookie.setMaxAge(0);
        response.addCookie(cookie);

        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }
}