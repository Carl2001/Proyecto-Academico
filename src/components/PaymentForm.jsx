// src/components/PaymentForm.jsx
import React, { useState } from "react";
import {useStripe,useElements,CardNumberElement,CardExpiryElement,CardCvcElement,} from "@stripe/react-stripe-js";
import Modal from "react-modal";
import "./PaymentForm.css";

const PaymentForm = () => {
    const stripe = useStripe();
    const elements = useElements();

    const [amount, setAmount] = useState("");
    const [cardHolderName, setCardHolderName] = useState("");
    const [zip, setZip] = useState("");
    const [country, setCountry] = useState("US");
    const [email, setEmail] = useState(""); 

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalMessage, setModalMessage] = useState("");

    const cardStyle = {
        style: {
            base: {
                color: "#32325d",
                fontSize: "16px",
                "::placeholder": {
                    color: "#aab7c4",
                },
            },
            invalid: {
                color: "#fa755a",
            },
        },
        showIcon: true,
    };

    const resetForm = () => {
        setAmount("");
        setCardHolderName("");
        setZip("");
        setCountry("US");
        setEmail("");
        elements.getElement(CardNumberElement)?.clear();
        elements.getElement(CardExpiryElement)?.clear();
        elements.getElement(CardCvcElement)?.clear();
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!stripe || !elements) {
            setModalMessage("Stripe no está configurado correctamente.");
            setIsModalOpen(true);
            return;
        }

        try {
            const cardNumberElement = elements.getElement(CardNumberElement);

            if (!amount || isNaN(amount) || amount <= 0) {
                setModalMessage("Por favor, ingresa un monto válido mayor a 0.");
                setIsModalOpen(true);
                return;
            }

            const { error, paymentMethod } = await stripe.createPaymentMethod({
                type: "card",
                card: cardNumberElement,
                billing_details: {
                    name: cardHolderName,
                    address: {
                        postal_code: zip,
                        country: country,
                    },
                },
            });

            if (error) {
                console.error(error);
                setModalMessage(`Error: ${error.message}`);
                setIsModalOpen(true);
                return;
            }

            const response = await fetch("http://localhost:5000/process-payment", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    paymentMethodId: paymentMethod.id,
                    amount: Math.round(amount * 100), // Convertir a centavos
                    email: email, // Enviamos el email al backend
                }),
            });

            const result = await response.json();
            if (result.success) {
                setModalMessage("¡Pago procesado exitosamente! Revisa tu correo electrónico.");
            } else {
                setModalMessage(`Error: ${result.error}`);
            }
            setIsModalOpen(true);
        } catch (err) {
            console.error("Error inesperado:", err);
            setModalMessage("Ocurrió un error inesperado al procesar el pago.");
            setIsModalOpen(true);
        }
    };

    return (
        <div className="payment-container">
            <h2>Formulario de Pago</h2>
            <form onSubmit={handleSubmit}>
                <div className="payment-field">
                    <label>Monto a pagar (USD)</label>
                    <input
                        type="number"
                        placeholder="Ingresa el monto"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        required
                        min="1"
                    />
                </div>

                <div className="payment-field">
                    <label>Nombre en la tarjeta</label>
                    <input
                        type="text"
                        placeholder="Card Holder Name"
                        value={cardHolderName}
                        onChange={(e) => setCardHolderName(e.target.value)}
                        required
                    />
                </div>

                {/* Nuevo campo para el email */}
                <div className="payment-field">
                    <label>Email</label>
                    <input
                        type="email"
                        placeholder="correo@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                </div>

                <div className="payment-field">
                    <label>Número de la tarjeta</label>
                    <CardNumberElement options={cardStyle} className="CardElement" />
                </div>

                <div className="payment-row">
                    <div className="payment-field">
                        <label>Caducidad</label>
                        <CardExpiryElement options={cardStyle} className="CardElement" />
                    </div>
                    <div className="payment-field">
                        <label>CVC</label>
                        <CardCvcElement options={cardStyle} className="CardElement" />
                    </div>
                </div>

                <div className="payment-row">
                    <div className="payment-field">
                        <label>País</label>
                        <select
                            value={country}
                            onChange={(e) => setCountry(e.target.value)}
                            required
                        >
                            <option value="US">United States</option>
                            <option value="CA">Canada</option>
                            <option value="MX">Mexico</option>
                        </select>
                    </div>
                    <div className="payment-field">
                        <label>Código Postal</label>
                        <input
                            type="text"
                            placeholder="Código Postal"
                            value={zip}
                            onChange={(e) => setZip(e.target.value)}
                            required
                        />
                    </div>
                </div>

                <button type="submit" disabled={!stripe}>
                    Pagar
                </button>
            </form>

            <Modal
                isOpen={isModalOpen}
                onRequestClose={() => {
                    setIsModalOpen(false);
                    resetForm();
                }}
                className="modal"
                overlayClassName="modal-overlay"
                contentLabel="Notificación de Pago"
            >
                <h2>Notificación</h2>
                <p>{modalMessage}</p>
                <button
                    onClick={() => {
                        setIsModalOpen(false);
                        resetForm();
                    }}
                >
                    De acuerdo
                </button>
            </Modal>
        </div>
    );
};

export default PaymentForm;
