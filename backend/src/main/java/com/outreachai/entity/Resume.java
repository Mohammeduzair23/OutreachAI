package com.outreachai.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;

/** Only the extracted text is stored, never the PDF file itself. */
@Entity
@Table(name = "resume_documents")
public class Resume {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "original_filename", nullable = false)
    private String originalFilename;

    @Column(name = "content_type", nullable = false)
    private String contentType = "application/pdf";

    @Column(name = "file_size_bytes", nullable = false)
    private long fileSizeBytes;

    @Column(name = "extracted_text")
    private String extractedText;

    @Column(name = "processing_status", nullable = false)
    private String processingStatus = "PROCESSED";

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected Resume() {}

    public Resume(UUID userId, String originalFilename, long fileSizeBytes, String extractedText) {
        this.userId = userId;
        this.originalFilename = originalFilename;
        this.fileSizeBytes = fileSizeBytes;
        this.extractedText = extractedText;
    }

    public UUID getId() { return id; }
    public String getOriginalFilename() { return originalFilename; }
    public String getExtractedText() { return extractedText; }
}
