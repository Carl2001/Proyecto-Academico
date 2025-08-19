import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from pymongo import MongoClient
from datetime import datetime

# Conexión a MongoDB
client = MongoClient("mongodb+srv://carlosramirezlaureano:Laureano123@analytics.40cp0.mongodb.net/?retryWrites=true&w=majority&appName=Analytics")
db = client["transactx_db"]  # Base de datos
emails_collection = db["emails"]  # Colección para correos

def enviar_email(email_destinatario, nombre, monto, tipo_tarjeta, tipo_funding, id_pago, motivo_rechazo=None):
    correo_origen = "laureanoc66@gmail.com"
    contraseña = "suzmxstbxhfqwfjq"  # Token de app

    # Seleccionar la plantilla según el motivo
    if motivo_rechazo:
        if "no es compatible" in motivo_rechazo.lower():
            plantilla = "templates/template_rechazo_incompatible.html"
            tipo_plantilla = "Rechazo - Tarjeta no compatible"
        elif "fondos insuficientes" in motivo_rechazo.lower():
            plantilla = "templates/template_rechazo_fondos.html"
            tipo_plantilla = "Rechazo - Fondos insuficientes"
        else:
            plantilla = "templates/template_rechazo_general.html"
            tipo_plantilla = "Rechazo - General"
    else:
        plantilla = "templates/email_template.html"
        tipo_plantilla = "Pago Exitoso"

    try:
        # Cargar la plantilla y personalizar
        with open(plantilla, "r", encoding="utf-8") as f:
            cuerpo_html = f.read().format(
                nombre=nombre,
                monto=monto,
                tipo_tarjeta=tipo_tarjeta,
                tipo_funding=tipo_funding,
                id_pago=id_pago,
                motivo_rechazo=motivo_rechazo or "Pago exitoso"
            )

        # Configurar el correo
        mensaje = MIMEMultipart("alternative")
        mensaje["Subject"] = "Notificación de Pago"
        mensaje["From"] = correo_origen
        mensaje["To"] = email_destinatario
        mensaje.attach(MIMEText(cuerpo_html, "html"))

        # Enviar correo
        with smtplib.SMTP("smtp.gmail.com", 587) as server:
            server.starttls()
            server.login(correo_origen, contraseña)
            server.send_message(mensaje)

        # Guardar estado "entregado" en MongoDB
        emails_collection.insert_one({
            "email": email_destinatario,
            "nombre": nombre,
            "monto": monto,
            "tipo_tarjeta": tipo_tarjeta,
            "tipo_funding": tipo_funding,
            "id_pago": id_pago,
            "motivo_rechazo": motivo_rechazo or "Pago exitoso",
            "tipo_plantilla": tipo_plantilla,
            "estado": "entregado",
            "fecha": datetime.now()
        })
    except Exception as e:
        # Guardar estado "fallido" en MongoDB
        emails_collection.insert_one({
            "email": email_destinatario,
            "estado": "fallido",
            "error": str(e),
            "fecha": datetime.now()
        })


