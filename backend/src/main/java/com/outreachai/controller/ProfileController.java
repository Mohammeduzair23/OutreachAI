package com.outreachai.controller;

import com.outreachai.dto.ProfileDto;
import com.outreachai.service.ProfileService;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {
    private final ProfileService profiles;

    public ProfileController(ProfileService profiles) { this.profiles = profiles; }

    @GetMapping
    public ProfileDto get(@AuthenticationPrincipal UUID userId) {
        return profiles.get(userId);
    }

    @PutMapping
    public ProfileDto update(@AuthenticationPrincipal UUID userId, @Valid @RequestBody ProfileDto body) {
        return profiles.update(userId, body);
    }
}
