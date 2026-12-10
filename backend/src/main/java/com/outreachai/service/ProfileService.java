package com.outreachai.service;

import com.outreachai.dto.ProfileDto;
import com.outreachai.entity.UserProfile;
import com.outreachai.repository.UserProfileRepository;
import lombok.extern.slf4j.Slf4j;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Slf4j
public class ProfileService {
    private final UserProfileRepository profiles;

    public ProfileService(UserProfileRepository profiles) { this.profiles = profiles; }

    @Transactional
    public ProfileDto get(UUID userId) {
        return toDto(findOrCreate(userId));
    }

    @Transactional
    public ProfileDto update(UUID userId, ProfileDto dto) {
        UserProfile p = findOrCreate(userId);
        p.setEducation(dto.education() == null ? new ArrayList<>() : new ArrayList<>(dto.education()));
        p.setExperience(dto.experience() == null ? new ArrayList<>() : new ArrayList<>(dto.experience()));
        p.setSkills(clean(dto.skills()));
        p.setInterests(clean(dto.interests()));
        p.setPreferredLocations(clean(dto.preferredLocations()));
        log.info("Profile updated: user={}", userId);
        return toDto(profiles.save(p));
    }

    private UserProfile findOrCreate(UUID userId) {
        return profiles.findByUserId(userId).orElseGet(() -> {
            profiles.insertIfAbsent(userId);
            return profiles.findByUserId(userId).orElseThrow();
        });
    }

    /** Trim, drop blanks, de-duplicate case-insensitively (keeps first spelling). */
    private static List<String> clean(List<String> in) {
        Map<String, String> seen = new LinkedHashMap<>();
        if (in != null) {
            for (String s : in) {
                if (s == null || s.isBlank()) continue;
                seen.putIfAbsent(s.trim().toLowerCase(), s.trim());
            }
        }
        return new ArrayList<>(seen.values());
    }

    private static ProfileDto toDto(UserProfile p) {
        return new ProfileDto(p.getEducation(), p.getSkills(), p.getExperience(),
                p.getInterests(), p.getPreferredLocations());
    }
}
