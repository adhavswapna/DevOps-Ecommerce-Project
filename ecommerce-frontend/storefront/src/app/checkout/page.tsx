"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

import { useCartStore } from "@/store/cartStore";
import { useAuthStore } from "@/store/auth.store";

import { createCheckoutOrder } from "@/api/checkout";

export default function CheckoutPage() {
  const router = useRouter();

  const user = useAuthStore((state) => state.user);

  const {
    items,
    cartTotal,
    address,
    setAddress,
    clear,
  } = useCartStore();

  const [loading, setLoading] = useState(false);

  // Select payment method BEFORE creating the order.
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "ONLINE">("COD");

  const placing = useRef(false);

  const updateAddress = (field: string, value: string) => {
    setAddress({
      ...address,
      [field]: value,
    });
  };

  const placeOrder = async () => {
    if (placing.current) return;

    placing.current = true;
    setLoading(true);

    try {
      if (!user?.id) {
        toast.error("Please login first");
        router.push("/login");
        return;
      }

      if (!items.length) {
        toast.error("Cart is empty");
        return;
      }

      if (
        !address.addressLine1 ||
        !address.city ||
        !address.phone
      ) {
        toast.error("Please fill delivery address");
        return;
      }

      const total = cartTotal();

      // IMPORTANT: Send the actual selected payment method.
      const orderPayload = {
        userId: user.id,
        totalAmount: total,
        paymentMethod,
        currency: "INR",
        address,
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          price: item.price,
        })),
      };

      console.log("📦 Creating order:", orderPayload);

      const order = await createCheckoutOrder(orderPayload);

      console.log("✅ Order response:", order);

      const orderId = order?.id || order?.orderId;

      if (!orderId) {
        throw new Error("Order ID missing from server response");
      }

      // ========================================
      // COD FLOW
      // ========================================

      if (paymentMethod === "COD") {
        console.log("💵 COD order created:", orderId);

        await clear();

        toast.success(
          "Order placed successfully! Pay when delivered."
        );

        router.push(`/orders/${orderId}`);

        return;
      }

      // ========================================
      // ONLINE PAYMENT FLOW
      // ========================================

      console.log("💳 Online order created:", orderId);

      toast.success("Order created. Proceed to payment.");

      const paymentUrl =
        `/payments?orderId=${encodeURIComponent(orderId)}` +
        `&amount=${encodeURIComponent(total)}`;

      router.push(paymentUrl);

    } catch (error: any) {
      console.error("❌ Checkout error:", error);
      console.error("Server response:", error?.response?.data);

      toast.error(
        error?.response?.data?.message ||
        error?.message ||
        "Checkout failed"
      );

    } finally {
      placing.current = false;
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">

        <h1 className="text-3xl font-bold mb-8">
          Checkout
        </h1>

        <div className="grid lg:grid-cols-3 gap-8">

          {/* DELIVERY ADDRESS */}

          <div className="lg:col-span-2">

            <div className="bg-white border rounded-2xl p-6">

              <h2 className="text-xl font-bold mb-5">
                Delivery Address
              </h2>

              {[
                "addressLine1",
                "city",
                "state",
                "pincode",
                "phone",
              ].map((field) => (
                <input
                  key={field}
                  value={(address as any)[field] || ""}
                  placeholder={field}
                  onChange={(e) =>
                    updateAddress(field, e.target.value)
                  }
                  className="border p-3 rounded-xl w-full mb-3"
                />
              ))}

            </div>

            {/* PAYMENT METHOD */}

            <div className="bg-white border rounded-2xl p-6 mt-6">

              <h2 className="text-xl font-bold mb-5">
                Select Payment Method
              </h2>

              <div className="grid sm:grid-cols-2 gap-4">

                <button
                  type="button"
                  onClick={() => setPaymentMethod("COD")}
                  className={`border-2 rounded-xl p-5 text-left ${
                    paymentMethod === "COD"
                      ? "border-green-600 bg-green-50"
                      : "border-gray-200"
                  }`}
                >
                  <div className="text-2xl mb-2">💵</div>

                  <div className="font-bold">
                    Cash on Delivery
                  </div>

                  <p className="text-sm text-gray-600 mt-1">
                    Pay when your order is delivered.
                  </p>

                  {paymentMethod === "COD" && (
                    <p className="text-green-700 font-semibold mt-2">
                      ✓ Selected
                    </p>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod("ONLINE")}
                  className={`border-2 rounded-xl p-5 text-left ${
                    paymentMethod === "ONLINE"
                      ? "border-blue-600 bg-blue-50"
                      : "border-gray-200"
                  }`}
                >
                  <div className="text-2xl mb-2">💳</div>

                  <div className="font-bold">
                    Online Payment
                  </div>

                  <p className="text-sm text-gray-600 mt-1">
                    Pay using UPI, card or net banking.
                  </p>

                  {paymentMethod === "ONLINE" && (
                    <p className="text-blue-700 font-semibold mt-2">
                      ✓ Selected
                    </p>
                  )}
                </button>

              </div>
            </div>

          </div>

          {/* ORDER SUMMARY */}

          <div className="bg-white border rounded-2xl p-6 h-fit">

            <h2 className="font-bold text-xl">
              Summary
            </h2>

            <div className="mt-5 flex justify-between">
              <span>Items</span>
              <span>{items.length}</span>
            </div>

            <div className="mt-5 border-t pt-5 flex justify-between text-2xl font-bold">
              <span>Total</span>
              <span>₹{cartTotal()}</span>
            </div>

            <div className="mt-4 text-sm">
              Payment method:{" "}
              <strong>
                {paymentMethod === "COD"
                  ? "Cash on Delivery"
                  : "Online Payment"}
              </strong>
            </div>

            <button
              disabled={loading || !items.length}
              onClick={placeOrder}
              className="mt-6 w-full bg-yellow-400 hover:bg-yellow-500 py-3 rounded-full font-bold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading
                ? "Placing Order..."
                : paymentMethod === "COD"
                ? "Place COD Order"
                : "Continue to Payment"}
            </button>

          </div>

        </div>
      </div>
    </main>
  );
}
