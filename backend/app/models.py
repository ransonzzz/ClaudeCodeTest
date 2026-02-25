from datetime import date, datetime
from sqlalchemy import (
    Column, Integer, String, Date, DateTime, Numeric, ForeignKey, Index, Enum as SAEnum
)
from sqlalchemy.orm import relationship
from app.database import Base
import enum


class AccountType(str, enum.Enum):
    SIMPLE = "simple"
    MULTI_ASSET = "multi_asset"


class Account(Base):
    __tablename__ = "accounts"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), nullable=False, unique=True)
    type = Column(SAEnum(AccountType), nullable=False)
    created_date = Column(Date, nullable=False, default=date.today)
    created_at = Column(DateTime, default=datetime.now)
    updated_at = Column(DateTime, default=datetime.now, onupdate=datetime.now)

    ledger_entries = relationship("LedgerEntry", back_populates="account", cascade="all, delete-orphan")


class AssetCategory(Base):
    __tablename__ = "asset_categories"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), nullable=False, unique=True)
    created_date = Column(Date, nullable=False, default=date.today)
    created_at = Column(DateTime, default=datetime.now)
    updated_at = Column(DateTime, default=datetime.now, onupdate=datetime.now)

    ledger_entries = relationship("LedgerEntry", back_populates="asset_category")


class LedgerEntry(Base):
    __tablename__ = "ledger_entries"

    id = Column(Integer, primary_key=True, autoincrement=True)
    update_date = Column(String(8), nullable=False, index=True)  # YYYYMMDD
    account_id = Column(Integer, ForeignKey("accounts.id"), nullable=False)
    account_name = Column(String(100), nullable=False)
    account_type = Column(SAEnum(AccountType), nullable=False)
    asset_category_id = Column(Integer, ForeignKey("asset_categories.id"), nullable=True)
    asset_category_name = Column(String(100), nullable=True)
    asset_code = Column(String(50), nullable=True)
    asset_name = Column(String(100), nullable=True)
    current_value = Column(Numeric(16, 2), nullable=False)
    currency = Column(String(10), nullable=False, default="CNY")
    created_at = Column(DateTime, default=datetime.now)
    updated_at = Column(DateTime, default=datetime.now, onupdate=datetime.now)

    account = relationship("Account", back_populates="ledger_entries")
    asset_category = relationship("AssetCategory", back_populates="ledger_entries")

    __table_args__ = (
        Index("ix_ledger_date_account", "update_date", "account_id"),
        Index("ix_ledger_date_account_asset", "update_date", "account_id", "asset_category_id", "asset_code"),
    )
