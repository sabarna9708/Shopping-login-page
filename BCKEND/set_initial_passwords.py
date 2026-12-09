
from database import SessionLocal
from models import User
from auth import hash_password


db = SessionLocal()

try:

    initial_users = {
        "admin@shopping.com": "Admin@123",
        "arun@gmail.com": "Arun@123",
        "priya@gmail.com": "Priya@123"
    }

    for email, password in initial_users.items():

        user = db.query(User).filter(
            User.email == email
        ).first()

        if user:

            user.password = hash_password(password)

            print(f"Password updated for {email}")

        else:

            print(f"User not found: {email}")

    db.commit()

    print("All existing user passwords processed successfully.")

except Exception as e:

    db.rollback()
    print("Error:", e)

finally:

    db.close()
