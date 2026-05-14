import { createBrowserRouter, Navigate } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import LoginPage from '@/pages/LoginPage';
import ProductosPage from '@/pages/ProductosPage';
import PedidosPage from '@/pages/PedidosPage';
import ArmadoPage from '@/pages/ArmadoPage';
import ClientesPage from '@/pages/ClientesPage';
import ProveedoresPage from '@/pages/ProveedoresPage';
import CategoriasPage from '@/pages/CategoriasPage';

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <Navigate to="/pedidos" replace /> },
          { path: 'productos', element: <ProductosPage /> },
          { path: 'pedidos', element: <PedidosPage /> },
          { path: 'armado', element: <ArmadoPage /> },
          { path: 'clientes', element: <ClientesPage /> },
          { path: 'proveedores', element: <ProveedoresPage /> },
          { path: 'categorias', element: <CategoriasPage /> },
        ],
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/pedidos" replace />,
  },
]);
