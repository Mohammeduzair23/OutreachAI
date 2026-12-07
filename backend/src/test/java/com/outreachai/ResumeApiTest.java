package com.outreachai;

import static org.hamcrest.Matchers.hasItems;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.outreachai.support.IntegrationTestBase;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.ResultActions;

class ResumeApiTest extends IntegrationTestBase {
    @Autowired JdbcTemplate jdbc;

    /** Builds a one-page PDF; empty text gives a blank page (like a scanned CV with no text layer). */
    private static byte[] pdf(String text) throws IOException {
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PDPage page = new PDPage();
            doc.addPage(page);
            if (!text.isEmpty()) {
                try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                    cs.beginText();
                    cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 12);
                    cs.newLineAtOffset(50, 700);
                    cs.showText(text);
                    cs.endText();
                }
            }
            doc.save(out);
            return out.toByteArray();
        }
    }

    private ResultActions upload(Session s, String filename, String contentType, byte[] bytes) throws Exception {
        return mvc.perform(multipart("/api/resumes")
                .file(new MockMultipartFile("file", filename, contentType, bytes))
                .header("Authorization", s.bearer()));
    }

    @Test
    void validPdf_returnsTextAndSuggestedSkills() throws Exception {
        upload(register(uniqueEmail()), "cv.pdf", "application/pdf",
                pdf("Skills: Java, Spring Boot, React and PostgreSQL"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.extractedText", containsString("Spring Boot")))
                .andExpect(jsonPath("$.suggestedSkills", hasItems("Java", "Spring Boot", "React", "PostgreSQL")))
                .andExpect(jsonPath("$.suggestedSkills", not(hasItem("JavaScript"))));
    }

    @Test
    void fakePdf_isRejectedByContentNotByName() throws Exception {
        upload(register(uniqueEmail()), "cv.pdf", "application/pdf", "just text".getBytes(StandardCharsets.UTF_8))
                .andExpect(status().isBadRequest());
    }

    @Test
    void pdfWithoutText_returns422() throws Exception {
        upload(register(uniqueEmail()), "scan.pdf", "application/pdf", pdf(""))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void oversizedFile_returns413() throws Exception {
        byte[] big = new byte[6 * 1024 * 1024];
        System.arraycopy("%PDF-".getBytes(StandardCharsets.US_ASCII), 0, big, 0, 5);
        upload(register(uniqueEmail()), "big.pdf", "application/pdf", big)
                .andExpect(status().isPayloadTooLarge());
    }

    @Test
    void withoutToken_returns401() throws Exception {
        mvc.perform(multipart("/api/resumes")
                        .file(new MockMultipartFile("file", "cv.pdf", "application/pdf", pdf("Java"))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void secondUpload_replacesTheFirst() throws Exception {
        Session s = register(uniqueEmail());
        upload(s, "one.pdf", "application/pdf", pdf("Java")).andExpect(status().isCreated());
        upload(s, "two.pdf", "application/pdf", pdf("Python")).andExpect(status().isCreated());
        Integer count = jdbc.queryForObject(
                "select count(*) from resume_documents where user_id = ?", Integer.class, s.id());
        assertEquals(1, count);
    }
}
