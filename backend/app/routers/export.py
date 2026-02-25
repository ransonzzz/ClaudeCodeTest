import io
import csv
from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from openpyxl import Workbook
from app.database import get_db
from app.models import LedgerEntry, Account, AssetCategory

router = APIRouter(prefix="/api/export", tags=["export"])

LEDGER_HEADERS = [
    "ID", "数据更新日期", "账户ID", "账户名称", "账户类型",
    "资产类别ID", "资产类别名称", "具体资产代码", "具体资产名称",
    "现值金额", "币种",
]

ACCOUNT_HEADERS = ["账户ID", "账户名称", "账户类型", "账户建立日期"]
CATEGORY_HEADERS = ["资产类别ID", "资产类别名称", "资产类别建立日期"]


def _ledger_rows(db: Session, update_date: str | None):
    q = db.query(LedgerEntry)
    if update_date:
        q = q.filter(LedgerEntry.update_date == update_date)
    for e in q.order_by(LedgerEntry.update_date.desc(), LedgerEntry.account_id, LedgerEntry.id):
        yield [
            e.id, e.update_date, e.account_id, e.account_name,
            "简单账户" if e.account_type.value == "simple" else "多资产账户",
            e.asset_category_id or "", e.asset_category_name or "",
            e.asset_code or "", e.asset_name or "",
            float(e.current_value), e.currency,
        ]


def _account_rows(db: Session):
    for a in db.query(Account).order_by(Account.id):
        yield [
            a.id, a.name,
            "简单账户" if a.type.value == "simple" else "多资产账户",
            str(a.created_date),
        ]


def _category_rows(db: Session):
    for c in db.query(AssetCategory).order_by(AssetCategory.id):
        yield [c.id, c.name, str(c.created_date)]


@router.get("/ledger/csv")
def export_ledger_csv(update_date: str | None = Query(None), db: Session = Depends(get_db)):
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(LEDGER_HEADERS)
    for row in _ledger_rows(db, update_date):
        writer.writerow(row)
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=ledger.csv"},
    )


@router.get("/ledger/excel")
def export_ledger_excel(update_date: str | None = Query(None), db: Session = Depends(get_db)):
    wb = Workbook()
    # Ledger sheet
    ws = wb.active
    ws.title = "记账宽表"
    ws.append(LEDGER_HEADERS)
    for row in _ledger_rows(db, update_date):
        ws.append(row)
    # Accounts sheet
    ws2 = wb.create_sheet("账户维表")
    ws2.append(ACCOUNT_HEADERS)
    for row in _account_rows(db):
        ws2.append(row)
    # Categories sheet
    ws3 = wb.create_sheet("资产类别维表")
    ws3.append(CATEGORY_HEADERS)
    for row in _category_rows(db):
        ws3.append(row)

    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return StreamingResponse(
        buf,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=family_assets.xlsx"},
    )


@router.get("/accounts/csv")
def export_accounts_csv(db: Session = Depends(get_db)):
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(ACCOUNT_HEADERS)
    for row in _account_rows(db):
        writer.writerow(row)
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=accounts.csv"},
    )


@router.get("/categories/csv")
def export_categories_csv(db: Session = Depends(get_db)):
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(CATEGORY_HEADERS)
    for row in _category_rows(db):
        writer.writerow(row)
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=categories.csv"},
    )
