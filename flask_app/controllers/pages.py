from flask_app import app
from flask import render_template

@app.route("/")
def intro():
    return render_template("intro.html")

@app.route("/shop")
def shop():
    return render_template("index.html")
