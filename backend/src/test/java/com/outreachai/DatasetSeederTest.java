package com.outreachai;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertEquals;

import com.outreachai.service.dataset.DatasetSeeder;
import com.outreachai.support.IntegrationTestBase;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

class DatasetSeederTest extends IntegrationTestBase {
    @Autowired JdbcTemplate jdbc;
    @Autowired DatasetSeeder seeder;

    private int count(String sql) { return jdbc.queryForObject(sql, Integer.class); }

    @Test
    void seededData_isSourced_andNeverClaimsAnEmail() {
        assertThat(count("select count(*) from startups")).isGreaterThanOrEqualTo(4);
        assertThat(count("select count(*) from founders")).isGreaterThanOrEqualTo(8);
        assertEquals(0, count("""
                select count(*) from startups s
                where not exists (select 1 from startup_sources x where x.startup_id = s.id)"""));
        assertEquals(0, count("""
                select count(*) from founders f
                where not exists (select 1 from founder_sources x where x.founder_id = f.id)"""));
        assertEquals(0, count("select count(*) from founders where email is not null or email_status <> 'UNKNOWN'"));
    }

    @Test
    void seedingTwice_createsNoDuplicates() {
        String[] tables = {"startups", "founders", "startup_sources", "founder_sources"};
        int[] before = new int[tables.length];
        for (int i = 0; i < tables.length; i++) before[i] = count("select count(*) from " + tables[i]);

        seeder.seed();

        for (int i = 0; i < tables.length; i++) {
            assertEquals(before[i], count("select count(*) from " + tables[i]), tables[i]);
        }
    }
}
