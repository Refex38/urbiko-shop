import { db } from "@/src/prisma/db";
import DashboardClient from "@/components/admin/DashboardClient";

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const orders = await db.orm.public.Orders.all();
  const users = await db.orm.public.Profiles.all();
  
  const totalRevenueCents = orders
    .filter(o => o.paymentStatus === 'paid')
    .reduce((acc, curr) => acc + curr.totalCents, 0);

  const pendingOrders = orders.filter(o => o.status !== 'delivered' && o.status !== 'cancelled').length;
  
  const sortedOrders = [...orders].sort((a, b) => new Date(String(b.placedAt)).getTime() - new Date(String(a.placedAt)).getTime());
  const recentOrders = sortedOrders.slice(0, 10).map(o => ({
    id: o.id,
    orderNumber: o.orderNumber,
    customerEmail: o.customerEmail,
    createdAt: o.placedAt,
    totalCents: o.totalCents,
    status: o.status,
    paymentStatus: o.paymentStatus
  }));

  const sortedUsers = [...users].sort((a, b) => new Date(String(b.createdAt)).getTime() - new Date(String(a.createdAt)).getTime());
  const recentUsers = sortedUsers.slice(0, 10).map(u => ({
    id: u.id,
    firstName: u.firstName,
    lastName: u.lastName,
    role: u.role,
    isBanned: false,
    createdAt: u.createdAt
  }));

  const stats = {
    totalRevenueCents,
    pendingOrders,
    totalOrders: orders.length,
    totalUsers: users.length
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="mb-6 sm:mb-8 border-b border-[#262626] pb-4 sm:pb-6">
        <h1 className="text-2xl sm:text-3xl font-heading font-extrabold uppercase tracking-wider text-white">Resumen General</h1>
        <p className="text-xs font-mono text-gray-500 mt-1">TELEMETRY // STORE OPERATIONS DASHBOARD</p>
      </div>
      <DashboardClient stats={stats} recentOrders={recentOrders} recentUsers={recentUsers} />
    </div>
  );
}
