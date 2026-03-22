export function getProductStatus(expiryDate) {
    const today = new Date();
    const exp = new Date(expiryDate);

    // normalizza orario
    today.setHours(0, 0, 0, 0);
    exp.setHours(0, 0, 0, 0);

    const diffMs = exp.getTime() - today.getTime();
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
        return { status: "expired", daysToExpiry: diffDays };
    }

    if (diffDays <= 3) {
        return { status: "expiring", daysToExpiry: diffDays };
    }

    return { status: "ok", daysToExpiry: diffDays };
}
