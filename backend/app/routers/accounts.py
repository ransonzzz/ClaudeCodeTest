from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import date
from app.database import get_db
from app.models import Account
from app.schemas import AccountCreate, AccountUpdate, AccountOut

router = APIRouter(prefix="/api/accounts", tags=["accounts"])


@router.get("", response_model=list[AccountOut])
def list_accounts(db: Session = Depends(get_db)):
    accounts = db.query(Account).order_by(Account.id).all()
    return [AccountOut.from_orm_obj(a) for a in accounts]


@router.get("/{account_id}", response_model=AccountOut)
def get_account(account_id: int, db: Session = Depends(get_db)):
    account = db.get(Account, account_id)
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    return AccountOut.from_orm_obj(account)


@router.post("", response_model=AccountOut, status_code=201)
def create_account(data: AccountCreate, db: Session = Depends(get_db)):
    existing = db.query(Account).filter(Account.name == data.name).first()
    if existing:
        raise HTTPException(status_code=400, detail="Account name already exists")
    account = Account(
        name=data.name,
        type=data.type,
        created_date=data.created_date or date.today(),
    )
    db.add(account)
    db.commit()
    db.refresh(account)
    return AccountOut.from_orm_obj(account)


@router.put("/{account_id}", response_model=AccountOut)
def update_account(account_id: int, data: AccountUpdate, db: Session = Depends(get_db)):
    account = db.get(Account, account_id)
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    if data.name is not None:
        dup = db.query(Account).filter(Account.name == data.name, Account.id != account_id).first()
        if dup:
            raise HTTPException(status_code=400, detail="Account name already exists")
        account.name = data.name
    if data.type is not None:
        account.type = data.type
    db.commit()
    db.refresh(account)
    return AccountOut.from_orm_obj(account)


@router.delete("/{account_id}", status_code=204)
def delete_account(account_id: int, db: Session = Depends(get_db)):
    account = db.get(Account, account_id)
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    db.delete(account)
    db.commit()
