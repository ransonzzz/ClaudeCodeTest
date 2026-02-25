"""Seed initial data based on user's existing accounts and asset categories."""
from datetime import date
from sqlalchemy.orm import Session
from app.models import Account, AssetCategory, AccountType


INITIAL_ACCOUNTS = [
    # (name, type)
    # ── 多资产账户 (需细分到具体资产) ──
    ("华泰证券", AccountType.MULTI_ASSET),
    ("富途证券-港股", AccountType.MULTI_ASSET),
    ("富途证券-美股", AccountType.MULTI_ASSET),
    ("长桥证券-港股", AccountType.MULTI_ASSET),
    ("长桥证券-美股", AccountType.MULTI_ASSET),
    ("支付宝-基金", AccountType.MULTI_ASSET),
    ("天天基金", AccountType.MULTI_ASSET),
    # ── 简单账户 (只记总额) ──
    ("招商银行-活期", AccountType.SIMPLE),
    ("招商银行-理财", AccountType.SIMPLE),
    ("微信零钱通", AccountType.SIMPLE),
    ("支付宝-余额宝", AccountType.SIMPLE),
]

INITIAL_CATEGORIES = [
    # ── 权益类 ──
    "沪深300",
    "中证500",
    "中证1000",
    "创业板指",
    "科创50",
    "上证50",
    "恒生指数",
    "恒生科技",
    "纳斯达克100",
    "标普500",
    # ── 主题/行业 ──
    "红利",
    "消费",
    "医药",
    "半导体",
    "新能源",
    # ── 固收类 ──
    "国债",
    "信用债",
    # ── 商品类 ──
    "黄金",
    # ── 其他 ──
    "货币基金",
    "现金及等价物",
]


def seed_data(db: Session):
    """Insert initial data if tables are empty."""
    if db.query(Account).count() > 0:
        return  # Already seeded

    for name, acc_type in INITIAL_ACCOUNTS:
        db.add(Account(name=name, type=acc_type, created_date=date.today()))

    for name in INITIAL_CATEGORIES:
        db.add(AssetCategory(name=name, created_date=date.today()))

    db.commit()
