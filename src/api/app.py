from fastapi import FastAPI
from .routes import frontend, health

def create_app(lifespan) -> FastAPI:
    app = FastAPI(lifespan=lifespan)
    app.include_router(health.router)
    
    
    frontend.register(app)
    return app