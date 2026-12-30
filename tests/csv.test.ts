import { describe, expect, it } from "vitest";
import { escapeCsvCell, leadsToCsv, parseLeadsCsv } from "@/lib/csv";

describe("CSV utilities", () => {
  it("neutralizes spreadsheet formula injection", () => {
    expect(escapeCsvCell("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
    expect(escapeCsvCell("+1234")).toBe("'+1234");
    expect(escapeCsvCell("normal")).toBe("normal");
    expect(escapeCsvCell('hello, "world"')).toBe('"hello, ""world"""');
  });

  it("parses CSV, detects duplicates, and skips invalid rows", () => {
    const csv = [
      "name,email,company,tags,status",
      'Alice,alice@acme.com,"Acme, Inc.",saas;founder,qualified',
      "Dup,existing@acme.com,Acme,,new",
      "BadRow,not-an-email,Acme,,new",
      "AliceAgain,ALICE@acme.com,Acme,,new",
    ].join("\n");

    const result = parseLeadsCsv(csv, new Set(["existing@acme.com"]));
    expect(result.leads).toHaveLength(1);
    expect(result.leads[0].email).toBe("alice@acme.com");
    expect(result.leads[0].company).toBe("Acme, Inc.");
    expect(result.leads[0].tags).toEqual(["saas", "founder"]);
    expect(result.leads[0].status).toBe("qualified");
    expect(result.duplicates).toBe(2);
    expect(result.invalidRows).toBe(1);
  });

  it("exports leads back to CSV safely", () => {
    const csv = leadsToCsv([
      {
        id: "1",
        name: "=malicious",
        email: "a@b.com",
        company: "B Inc",
        status: "new",
        tags: ["vip"],
      },
    ]);
    expect(csv).toContain("'=malicious");
    expect(csv).toContain("a@b.com");
  });
});
