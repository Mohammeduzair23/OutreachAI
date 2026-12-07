package com.outreachai.entity;

import com.outreachai.dto.EducationEntry;
import com.outreachai.dto.ExperienceEntry;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "user_profiles")
public class UserProfile {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "user_id", nullable = false, unique = true)
    private UUID userId;

    @JdbcTypeCode(SqlTypes.JSON) @Column(columnDefinition = "jsonb", nullable = false)
    private List<EducationEntry> education = new ArrayList<>();

    @JdbcTypeCode(SqlTypes.JSON) @Column(columnDefinition = "jsonb", nullable = false)
    private List<String> skills = new ArrayList<>();

    @JdbcTypeCode(SqlTypes.JSON) @Column(columnDefinition = "jsonb", nullable = false)
    private List<ExperienceEntry> experience = new ArrayList<>();

    @JdbcTypeCode(SqlTypes.JSON) @Column(columnDefinition = "jsonb", nullable = false)
    private List<String> interests = new ArrayList<>();

    @JdbcTypeCode(SqlTypes.JSON) @Column(name = "preferred_locations", columnDefinition = "jsonb", nullable = false)
    private List<String> preferredLocations = new ArrayList<>();

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected UserProfile() {}

    public List<EducationEntry> getEducation() { return education; }
    public List<String> getSkills() { return skills; }
    public List<ExperienceEntry> getExperience() { return experience; }
    public List<String> getInterests() { return interests; }
    public List<String> getPreferredLocations() { return preferredLocations; }

    public void setEducation(List<EducationEntry> v) { this.education = v; }
    public void setSkills(List<String> v) { this.skills = v; }
    public void setExperience(List<ExperienceEntry> v) { this.experience = v; }
    public void setInterests(List<String> v) { this.interests = v; }
    public void setPreferredLocations(List<String> v) { this.preferredLocations = v; }
}
