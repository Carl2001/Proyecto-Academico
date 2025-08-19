from flask import Flask, request, jsonify
from flask_cors import CORS
from pymongo import MongoClient
import stripe
from datetime import datetime
from email_sender import enviar_email

# Inicialización de Flask y CORS
app = Flask(__name__)
CORS(app)

# Configuración de Stripe
stripe.api_key = "sk_test_51QNtv9HFAHveAGcA4Hh4gwD77o43Ogm0HlekWErEXrTugEg4QBvwOa4A0TUPLkl3J97NekMQWUlQnrNbyQZ5MVK900sABf18Tf"

# Conexión a MongoDB Atlas
client = MongoClient("mongodb+srv://carlosramirezlaureano:Laureano123@analytics.40cp0.mongodb.net/?retryWrites=true&w=majority&appName=Analytics")
db = client["transactx_db"]  # Nombre de la base de datos
pagos_collection = db["pagos"]  # Colección para pagos
emails_collection = db["emails"]  # Colección de correos electrónicos


# Ruta inicial de prueba
@app.route("/", methods=["GET"])
def index():
    return jsonify({"message": "Servidor Flask funcionando correctamente"}), 200

# Ruta para procesar pagos
@app.route("/process-payment", methods=["POST"])
def process_payment():
    try:
        # Datos recibidos del frontend
        data = request.json
        payment_method_id = data.get("paymentMethodId")
        amount = data.get("amount")
        email = data.get("email")

        if not payment_method_id or not amount or not email:
            return jsonify({"success": False, "error": "Datos incompletos"}), 400

        # Recuperar detalles del método de pago
        pm = stripe.PaymentMethod.retrieve(payment_method_id)
        nombre = pm.billing_details.name or "Usuario"
        tipo_tarjeta = pm.card.brand
        tipo_funding = pm.card.funding

        # Crear intento de pago
        payment_intent = stripe.PaymentIntent.create(
            amount=amount,
            currency="usd",
            payment_method=payment_method_id,
            confirm=True,
            automatic_payment_methods={"enabled": True, "allow_redirects": "never"}
        )

        # Guardar pago exitoso en MongoDB
        pagos_collection.insert_one({
            "nombre": nombre,
            "email": email,
            "monto": amount / 100,
            "estado": "exitoso",
            "motivo_rechazo": None,
            "fecha": datetime.now(),
            "id_pago": payment_intent.id
        })

        # Enviar correo de confirmación
        enviar_email(email, nombre, amount / 100, tipo_tarjeta, tipo_funding, payment_intent.id)

        return jsonify({"success": True, "paymentIntent": payment_intent})

    except stripe.error.CardError as e:
        # Manejar pagos fallidos y guardar en MongoDB
        pagos_collection.insert_one({
            "nombre": "Desconocido",
            "email": data.get("email"),
            "monto": data.get("amount") / 100 if data.get("amount") else 0,
            "estado": "fallido",
            "motivo_rechazo": e.user_message,
            "fecha": datetime.now(),
            "id_pago": None
        })

        # Enviar correo con plantilla dinámica según motivo de rechazo
        enviar_email(
            data.get("email"), "Usuario", data.get("amount") / 100,
            "Desconocida", "Desconocida", None, e.user_message
        )

        return jsonify({"success": False, "error": e.user_message}), 400

    except Exception as e:
        return jsonify({"success": False, "error": f"Error inesperado: {str(e)}"}), 500

# Ruta para obtener estadísticas de transacciones
@app.route("/transactions/stats", methods=["GET"])
def transaction_stats():
    try:
        # Calcular totales
        total_transacciones = pagos_collection.count_documents({})
        exitosos = pagos_collection.count_documents({"estado": "exitoso"})
        fallidos = pagos_collection.count_documents({"estado": "fallido"})

        # Calcular porcentajes
        porcentaje_exitosos = (exitosos / total_transacciones * 100) if total_transacciones > 0 else 0
        porcentaje_fallidos = (fallidos / total_transacciones * 100) if total_transacciones > 0 else 0

        # Obtener motivos de rechazo
        motivos_rechazo = pagos_collection.aggregate([
            {"$match": {"estado": "fallido"}},
            {"$group": {"_id": "$motivo_rechazo", "count": {"$sum": 1}}}
        ])
        motivos_rechazo = [{"motivo": r["_id"] or "Desconocido", "cantidad": r["count"]} for r in motivos_rechazo]

        # Calcular comisiones
        comisiones_totales = pagos_collection.aggregate([
            {"$match": {"estado": "exitoso"}},
            {"$group": {"_id": None, "comisiones": {"$sum": {"$add": [{"$multiply": ["$monto", 0.029]}, 0.30]}}}}
        ])
        comisiones = list(comisiones_totales)
        comisiones_total = comisiones[0]["comisiones"] if comisiones else 0

        # Respuesta
        return jsonify({
            "total_transacciones": total_transacciones,
            "porcentaje_exitosos": round(porcentaje_exitosos, 2),
            "porcentaje_fallidos": round(porcentaje_fallidos, 2),
            "motivos_rechazo": motivos_rechazo,
            "total_motivos_rechazo": sum([r["cantidad"] for r in motivos_rechazo]),
            "comisiones_totales": round(comisiones_total, 2)
        })
    except Exception as e:
        print(f"Error en /transactions/stats: {e}")
        return jsonify({"error": "Error interno del servidor"}), 500


@app.route("/emails/stats", methods=["GET"])
def email_stats():
    try:
        total_correos = emails_collection.count_documents({})
        entregados = emails_collection.count_documents({"estado": "entregado"})
        fallidos = emails_collection.count_documents({"estado": "fallido"})

        # Correos por tipo de plantilla
        plantillas = emails_collection.aggregate([
            {"$match": {"estado": "entregado"}},
            {"$group": {"_id": "$tipo_plantilla", "count": {"$sum": 1}}}
        ])
        plantillas_resumen = [{"plantilla": p["_id"], "cantidad": p["count"]} for p in plantillas]

        return jsonify({
            "total_correos": total_correos,
            "entregados": entregados,
            "fallidos": fallidos,
            "plantillas": plantillas_resumen
        })
    except Exception as e:
        return jsonify({"error": f"Error al obtener estadísticas: {str(e)}"}), 500




if __name__ == "__main__":
    app.run(port=5000, debug=True)

