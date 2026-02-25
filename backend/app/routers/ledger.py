from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.models import LedgerEntry, Account, AssetCategory
from app.schemas import (
    LedgerEntryCreate, LedgerEntryUpdate, LedgerEntryOut,
    LedgerBatchCreate,
)

router = APIRouter(prefix="/api/ledger", tags=["ledger"])


def _populate_entry(entry: LedgerEntry, db: Session):
    """Fill denormalized fields from related tables."""
    account = db.get(Account, entry.account_id)
    if not account:
        raise HTTPException(status_code=400, detail=f"Account {entry.account_id} not found")
    entry.account_name = account.name
    entry.account_type = account.type

    if entry.asset_category_id:
        cat = db.get(AssetCategory, entry.asset_category_id)
        if not cat:
            raise HTTPException(status_code=400, detail=f"Asset category {entry.asset_category_id} not found")
        entry.asset_category_name = cat.name
    else:
        entry.asset_category_name = None


@router.get("", response_model=list[LedgerEntryOut])
def list_ledger(
    update_date: str | None = Query(None, pattern=r"^\d{8}$"),
    account_id: int | None = None,
    currency: str | None = None,
    db: Session = Depends(get_db),
):
    q = db.query(LedgerEntry)
    if update_date:
        q = q.filter(LedgerEntry.update_date == update_date)
    if account_id:
        q = q.filter(LedgerEntry.account_id == account_id)
    if currency:
        q = q.filter(LedgerEntry.currency == currency)
    return q.order_by(LedgerEntry.update_date.desc(), LedgerEntry.account_id, LedgerEntry.id).all()


@router.get("/dates", response_model=list[str])
def list_dates(db: Session = Depends(get_db)):
    """Return all distinct update_dates in descending order."""
    rows = (
        db.query(LedgerEntry.update_date)
        .distinct()
        .order_by(LedgerEntry.update_date.desc())
        .all()
    )
    return [r[0] for r in rows]


@router.get("/summary")
def ledger_summary(
    update_date: str = Query(..., pattern=r"^\d{8}$"),
    db: Session = Depends(get_db),
):
    """Return per-account totals for a given date, grouped by currency."""
    rows = (
        db.query(
            LedgerEntry.account_id,
            LedgerEntry.account_name,
            LedgerEntry.account_type,
            LedgerEntry.currency,
            func.sum(LedgerEntry.current_value).label("total_value"),
        )
        .filter(LedgerEntry.update_date == update_date)
        .group_by(LedgerEntry.account_id, LedgerEntry.currency)
        .order_by(LedgerEntry.account_id)
        .all()
    )
    return [
        {
            "account_id": r.account_id,
            "account_name": r.account_name,
            "account_type": r.account_type,
            "currency": r.currency,
            "total_value": float(r.total_value),
        }
        for r in rows
    ]


@router.get("/{entry_id}", response_model=LedgerEntryOut)
def get_entry(entry_id: int, db: Session = Depends(get_db)):
    entry = db.get(LedgerEntry, entry_id)
    if not entry:
        raise HTTPException(status_code=404, detail="Ledger entry not found")
    return entry


@router.post("", response_model=LedgerEntryOut, status_code=201)
def create_entry(data: LedgerEntryCreate, db: Session = Depends(get_db)):
    entry = LedgerEntry(
        update_date=data.update_date,
        account_id=data.account_id,
        asset_category_id=data.asset_category_id,
        asset_code=data.asset_code,
        asset_name=data.asset_name,
        current_value=data.current_value,
        currency=data.currency,
    )
    _populate_entry(entry, db)
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


@router.post("/batch", response_model=list[LedgerEntryOut], status_code=201)
def batch_create(data: LedgerBatchCreate, db: Session = Depends(get_db)):
    """Batch create ledger entries for one account on one date.
    Replaces existing entries for the same account+date combination.
    """
    # Delete old entries for this account+date
    db.query(LedgerEntry).filter(
        LedgerEntry.update_date == data.update_date,
        LedgerEntry.account_id == data.account_id,
    ).delete()

    results = []
    for item in data.entries:
        entry = LedgerEntry(
            update_date=data.update_date,
            account_id=data.account_id,
            asset_category_id=item.asset_category_id,
            asset_code=item.asset_code,
            asset_name=item.asset_name,
            current_value=item.current_value,
            currency=item.currency,
        )
        _populate_entry(entry, db)
        db.add(entry)
        results.append(entry)
    db.commit()
    for e in results:
        db.refresh(e)
    return results


@router.put("/{entry_id}", response_model=LedgerEntryOut)
def update_entry(entry_id: int, data: LedgerEntryUpdate, db: Session = Depends(get_db)):
    entry = db.get(LedgerEntry, entry_id)
    if not entry:
        raise HTTPException(status_code=404, detail="Ledger entry not found")
    if data.update_date is not None:
        entry.update_date = data.update_date
    if data.account_id is not None:
        entry.account_id = data.account_id
    if data.asset_category_id is not None:
        entry.asset_category_id = data.asset_category_id
    if data.asset_code is not None:
        entry.asset_code = data.asset_code
    if data.asset_name is not None:
        entry.asset_name = data.asset_name
    if data.current_value is not None:
        entry.current_value = data.current_value
    if data.currency is not None:
        entry.currency = data.currency
    _populate_entry(entry, db)
    db.commit()
    db.refresh(entry)
    return entry


@router.delete("/{entry_id}", status_code=204)
def delete_entry(entry_id: int, db: Session = Depends(get_db)):
    entry = db.get(LedgerEntry, entry_id)
    if not entry:
        raise HTTPException(status_code=404, detail="Ledger entry not found")
    db.delete(entry)
    db.commit()
