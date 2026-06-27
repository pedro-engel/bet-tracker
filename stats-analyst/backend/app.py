# Flask app factory for the stats-analyst backend.
# Registers CORS and the api blueprint; run directly to start the dev server.
import logging
from flask import Flask
from flask_cors import CORS
from routes.api import bp


def create_app():
    # Creates and configures the Flask application with CORS and the API blueprint.
    app = Flask(__name__)
    CORS(app)
    app.register_blueprint(bp)
    logging.basicConfig(level=logging.INFO)
    return app


if __name__ == "__main__":
    create_app().run(debug=True, host="0.0.0.0", port=5000)
