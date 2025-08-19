import React from "react";
import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import PaymentForm from "./components/PaymentForm";
import TransactionAnalytics from "./components/TransactionAnalytics";
import EmailAnalytics from "./components/EmailAnalytics";

// Coloca tu clave pública de Stripe
const stripePromise = loadStripe("pk_test_51QNtv9HFAHveAGcA7FsS6oOA7sZYPkbC0NRjMRT8LgmZT64gsb0g7buj8AgFFLxChHw3b4eN2B0hgmxWrDnEl1z9009CsbMhMm");


function App() {
    return (
        <Elements stripe={stripePromise}>
            <div>
                <PaymentForm />
                <TransactionAnalytics />
                <EmailAnalytics />
            </div>
        </Elements>
    );
}

export default App;

