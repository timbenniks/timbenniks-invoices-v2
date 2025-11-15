import Link from 'next/link'
import { getAdminOverviewStats, getAdminUsers } from '@/lib/db/admin'
import { updateUserRoleAction } from './users/actions'
import { Card, CardHeader, CardContent } from '@/components/ui'
import { Badge } from '@/components/ui'
import { Button } from '@/components/ui'
import { UserActivityViewer } from '@/components/admin/user-activity-viewer'
import { formatCurrency } from '@/lib/utils/currency'
import { formatDate } from '@/lib/utils/date'

export default async function AdminPage() {
  const stats = await getAdminOverviewStats()
  const users = await getAdminUsers()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-gray-600">
          Global overview of all users and invoices
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <h3 className="text-sm font-medium text-gray-500">Total Users</h3>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-gray-900">{stats.totalUsers}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h3 className="text-sm font-medium text-gray-500">Total Invoices</h3>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-gray-900">{stats.totalInvoices}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h3 className="text-sm font-medium text-gray-500">Total Revenue</h3>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-gray-900">
              {formatCurrency(stats.totalRevenue, 'EUR')}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h3 className="text-sm font-medium text-gray-500">Active Users (30 days)</h3>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-gray-900">{stats.activeUsersLast30Days}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold text-gray-900">User Management ({users.length})</h2>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto -mx-6 sm:mx-0">
            <div className="inline-block min-w-full align-middle">
              <div className="overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        User
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Role
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Created
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Last Activity
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Invoices
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Customers
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Revenue
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider sticky right-0 bg-gray-50 z-10">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {users.map((user) => (
                      <tr key={user.user_id} className="hover:bg-gray-50">
                          <td className="px-4 py-4 whitespace-nowrap">
                            <div className="text-sm font-medium text-gray-900">
                              {user.display_name || 'No name'}
                            </div>
                            <div className="text-sm text-gray-500">{user.email || 'No email'}</div>
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap">
                            <Badge variant={user.role === 'admin' ? 'success' : 'default'}>
                              {user.role}
                            </Badge>
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                            {user.created_at ? formatDate(user.created_at) : 'N/A'}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                            {user.last_activity_at ? formatDate(user.last_activity_at) : 'Never'}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap">
                            {user.invoice_count > 0 ? (
                              <Link
                                href={`/invoices?userId=${user.user_id}`}
                                className="text-sm font-medium text-indigo-600 hover:text-indigo-900 hover:underline"
                              >
                                {user.invoice_count}
                              </Link>
                            ) : (
                              <span className="text-sm text-gray-900">{user.invoice_count}</span>
                            )}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap">
                            {user.customer_count > 0 ? (
                              <Link
                                href={`/customers?userId=${user.user_id}`}
                                className="text-sm font-medium text-indigo-600 hover:text-indigo-900 hover:underline"
                              >
                                {user.customer_count}
                              </Link>
                            ) : (
                              <span className="text-sm text-gray-900">{user.customer_count}</span>
                            )}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">
                            {formatCurrency(user.total_revenue, 'EUR')}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm sticky right-0 bg-white z-10">
                            <div className="flex items-center gap-2">
                              <form action={updateUserRoleAction}>
                                <input type="hidden" name="userId" value={user.user_id} />
                                <input type="hidden" name="role" value={user.role === 'admin' ? 'user' : 'admin'} />
                                <Button
                                  type="submit"
                                  variant={user.role === 'admin' ? 'secondary' : 'primary'}
                                  size="sm"
                                >
                                  {user.role === 'admin' ? 'Make User' : 'Make Admin'}
                                </Button>
                              </form>
                              <UserActivityViewer
                                userId={user.user_id}
                                userName={user.display_name || user.email || 'User'}
                              />
                            </div>
                          </td>
                        </tr>
                    ))}
                    {users.length === 0 && (
                      <tr>
                        <td colSpan={8} className="px-4 py-4 text-center text-sm text-gray-500">
                          No users found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

