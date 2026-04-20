import { Injectable } from "@nestjs/common";
import { google } from "googleapis";
import { env } from "../../common/config/env.js";

@Injectable()
export class SheetsService {
  private readonly scopes = ["https://www.googleapis.com/auth/spreadsheets"];

  private getClient() {
    if (!env.GOOGLE_SERVICE_ACCOUNT_EMAIL || !env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY) {
      throw new Error("Google service account credentials are not configured");
    }
    const auth = new google.auth.JWT({
      email: env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      key: env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY.replace(/\\n/g, "\n"),
      scopes: this.scopes
    });
    return google.sheets({ version: "v4", auth });
  }

  async appendMessageRow(sheetName: string, row: string[]): Promise<void> {
    if (!env.GOOGLE_SHEETS_SPREADSHEET_ID) {
      throw new Error("GOOGLE_SHEETS_SPREADSHEET_ID is not configured");
    }
    const sheets = this.getClient();
    await sheets.spreadsheets.values.append({
      spreadsheetId: env.GOOGLE_SHEETS_SPREADSHEET_ID,
      range: `${sheetName}!A:A`,
      valueInputOption: "RAW",
      requestBody: { values: [row] }
    });
  }
}
