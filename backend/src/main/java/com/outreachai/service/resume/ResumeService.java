package com.outreachai.service.resume;

import com.outreachai.dto.ResumeResponse;
import com.outreachai.entity.Resume;
import com.outreachai.exception.ApiException;
import com.outreachai.repository.ResumeRepository;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.encryption.InvalidPasswordException;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.boot.autoconfigure.web.servlet.MultipartProperties;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

@Service
public class ResumeService {
    private static final Logger log = LoggerFactory.getLogger(ResumeService.class);
    private static final byte[] PDF_MAGIC = "%PDF-".getBytes(StandardCharsets.US_ASCII);
    private static final int MAX_PAGES = 10;
    private static final int MAX_TEXT_CHARS = 50_000;

    private final ResumeRepository resumes;
    private final long maxBytes;

    public ResumeService(ResumeRepository resumes, MultipartProperties multipart) {
        this.resumes = resumes;
        this.maxBytes = multipart.getMaxFileSize().toBytes();
    }

    /** Validates, extracts text, and keeps only the user's latest CV text (older ones are deleted). */
    @Transactional
    public ResumeResponse upload(UUID userId, MultipartFile file) {
        if (file.isEmpty()) throw ApiException.badRequest("File is empty");
        if (file.getSize() > maxBytes) throw ApiException.payloadTooLarge("File is too large");

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw ApiException.badRequest("Could not read the uploaded file");
        }
        // Check the real content, not the filename or the client-supplied content type.
        if (bytes.length < PDF_MAGIC.length || !Arrays.equals(Arrays.copyOf(bytes, PDF_MAGIC.length), PDF_MAGIC)) {
            throw ApiException.badRequest("Only PDF files are accepted");
        }

        String text = extractText(bytes);
        if (text.isBlank()) {
            throw ApiException.unprocessable(
                    "No readable text found. Scanned PDFs are not supported; please enter your details manually.");
        }

        resumes.deleteByUserId(userId);
        Resume saved = resumes.save(new Resume(userId, filename(file), bytes.length, text));
        var skills = SkillExtractor.extract(text);
        log.info("CV processed: user={}, {} bytes, {} chars, {} skills suggested", userId, bytes.length, text.length(), skills.size());
        return new ResumeResponse(saved.getId(), saved.getOriginalFilename(), text, skills);
    }

    private static String extractText(byte[] pdf) {
        try (PDDocument doc = Loader.loadPDF(pdf)) {
            if (doc.getNumberOfPages() > MAX_PAGES) {
                throw ApiException.badRequest("CV is too long (max " + MAX_PAGES + " pages)");
            }
            String text = new PDFTextStripper().getText(doc).replace("\u0000", "").strip(); // Postgres rejects NUL
            return text.length() > MAX_TEXT_CHARS ? text.substring(0, MAX_TEXT_CHARS) : text;
        } catch (InvalidPasswordException e) {
            throw ApiException.unprocessable("Password-protected PDFs are not supported");
        } catch (IOException e) {
            log.warn("PDF could not be parsed: {}", e.getMessage());
            throw ApiException.unprocessable("Could not read this PDF. It may be corrupted");
        }
    }

    private static String filename(MultipartFile file) {
        String name = file.getOriginalFilename() == null ? null
                : StringUtils.getFilename(StringUtils.cleanPath(file.getOriginalFilename()));
        if (name == null || name.isBlank()) name = "resume.pdf";
        return name.length() > 255 ? name.substring(0, 255) : name;
    }
}
