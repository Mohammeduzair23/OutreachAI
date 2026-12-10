package com.outreachai.service;

import com.outreachai.dto.AuthResponse;
import com.outreachai.dto.LoginRequest;
import com.outreachai.dto.RegisterRequest;
import com.outreachai.entity.User;
import com.outreachai.exception.ApiException;
import com.outreachai.repository.UserRepository;
import com.outreachai.security.JwtService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Slf4j
public class AuthService {
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;

    public AuthService(UserRepository users, PasswordEncoder encoder, JwtService jwt) {
        this.users = users;
        this.encoder = encoder;
        this.jwt = jwt;
    }

    @Transactional
    public AuthResponse register(RegisterRequest r) {
        String email = r.email().trim().toLowerCase();
        if (users.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("Email already registered");
        }
        User user = users.save(new User(r.name().trim(), email, encoder.encode(r.password())));
        log.info("User registered: id={}", user.getId());
        return toResponse(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest r) {
        User user = users.findByEmailIgnoreCase(r.email().trim())
                .filter(u -> encoder.matches(r.password(), u.getPasswordHash()))
                .orElseThrow(() -> {
                    log.warn("Failed login attempt");   // no email logged: it would be personal data
                    return ApiException.unauthorized("Invalid email or password");
                });
        log.info("User logged in: id={}", user.getId());
        return toResponse(user);
    }

    private AuthResponse toResponse(User u) {
        return new AuthResponse(jwt.create(u.getId()), u.getId(), u.getName(), u.getEmail());
    }
}
