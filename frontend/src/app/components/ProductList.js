// src/components/ProductList.js
"use client";
import { useState } from "react";
import Image from '@/components/SiteImage';

export default function ProductList({ initialProducts }) {
    const [products, setProducts] = useState(initialProducts);
    const [loading, setLoading] = useState(false);

    const addRandomProduct = () => {
        setLoading(true);
        setProducts([
            ...products,
            { id: Date.now(), title: "New Product", price: 99 },
        ]);
        setTimeout(() => {
            setLoading(false);
        }, 2000);
    };

    return (
        <div>
            <button
                disabled={loading}
                onClick={addRandomProduct}
                className={`bg-green-500 text-white p-2 rounded mb-4 flex items-center gap-2 ${loading ? "opacity-50 cursor-not-allowed" : ""
                    }`}
            >
                {loading && (
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                )}
                Add Product
            </button>

            {products.map((product) => (
                <div key={product.id} className="border p-2 my-2 rounded shadow">
                    <p className="font-bold">{product.title}</p>
                    <p>${product.price}</p>


                    <Image src={product.image} alt={product.title} width={200} height={200} />

                </div>
            ))}
        </div>
    );
}
