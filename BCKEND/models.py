
from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    DECIMAL,
    Enum,
    TIMESTAMP
)
from sqlalchemy.sql import func

from database import Base


# Users table
class User(Base):

    __tablename__ = "users"

    user_id = Column(Integer, primary_key=True, index=True)

    full_name = Column(String(100), nullable=False)

    email = Column(String(100), unique=True, nullable=False)

    password = Column(String(255), nullable=False)

    role = Column(
        Enum("admin", "customer"),
        default="customer"
    )

    created_at = Column(
        TIMESTAMP,
        server_default=func.current_timestamp()
    )


# Products table
class Product(Base):

    __tablename__ = "products"

    product_id = Column(Integer, primary_key=True, index=True)

    product_name = Column(String(150), nullable=False)

    description = Column(Text)

    category = Column(String(100))

    price = Column(DECIMAL(10, 2), nullable=False)

    stock = Column(Integer, default=0)

    image_url = Column(String(255))

    created_at = Column(
        TIMESTAMP,
        server_default=func.current_timestamp()
    )
