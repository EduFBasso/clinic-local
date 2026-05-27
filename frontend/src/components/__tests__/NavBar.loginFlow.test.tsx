import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../../contexts/ThemeContext';
import { NavBar } from '../../components/NavBar/NavBar';
// Mock clock hook to avoid alignment timers & network drift during test
vi.mock('../../hooks/useUtcClock', () => ({
    useUtcClock: () => ({
        nowLocal: new Date('2025-10-06T10:00:00Z'),
        nowCorrectedUTC: new Date('2025-10-06T10:00:00Z'),
        hhmmUTC: '10:00',
        driftMsApplied: 0,
    }),
}));

describe('NavBar password login flow', () => {
    function renderNavBar() {
        return render(
            <MemoryRouter>
                <ThemeProvider>
                    <NavBar />
                </ThemeProvider>
            </MemoryRouter>,
        );
    }

    beforeEach(() => {
        vi.restoreAllMocks();
        const store: Record<string, string> = {};
        // @ts-expect-error test shim
        global.localStorage = {
            getItem: (k: string) => (k in store ? store[k] : null),
            setItem: (k: string, v: string) => {
                store[k] = v;
            },
            removeItem: (k: string) => {
                delete store[k];
            },
            clear: () => {
                Object.keys(store).forEach(k => delete store[k]);
            },
        };
    });

    it('renderiza inputs de e-mail e senha', async () => {
        renderNavBar();

        expect(screen.getByPlaceholderText('E-mail')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('Senha')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Entrar/i })).toBeInTheDocument();
    });

    it('preenche email e senha e autentica', async () => {
        const professionalEmail = 'pro1@example.com';

        vi.spyOn(globalThis, 'fetch').mockImplementation(
            (input: RequestInfo | URL, init?: RequestInit) => {
                const url =
                    typeof input === 'string'
                        ? input
                        : input instanceof URL
                          ? input.toString()
                          : (input as Request).url;

                if (/\/token\/?$/.test(url) && init?.method === 'POST') {
                    return Promise.resolve(
                        new Response(
                            JSON.stringify({
                                access: 'tokenX',
                                refresh: 'refreshY',
                                professional: {
                                    id: 1,
                                    first_name: 'Ana',
                                    last_name: 'Silva',
                                    register_number: '123',
                                    email: professionalEmail,
                                },
                            }),
                            {
                                status: 200,
                                headers: { 'Content-Type': 'application/json' },
                            },
                        ),
                    );
                }

                return Promise.resolve(
                    new Response('not mocked', { status: 404 }),
                );
            },
        );

        renderNavBar();

        // Preenche email
        const emailInput = screen.getByPlaceholderText('E-mail');
        fireEvent.change(emailInput, { target: { value: professionalEmail } });

        // Preenche senha
        const passwordInput = screen.getByPlaceholderText('Senha');
        fireEvent.change(passwordInput, { target: { value: 'secret123' } });

        // Botão Entrar deve estar habilitado
        const enterBtn = screen.getByRole('button', { name: /Entrar/i });
        expect(enterBtn).not.toBeDisabled();
        fireEvent.click(enterBtn);

        // Token salvo no localStorage após login bem-sucedido
        await waitFor(
            () => {
                expect(localStorage.getItem('accessToken')).toBe('tokenX');
            },
            { timeout: 8000 },
        );

        // Botão Sair deve aparecer
        await waitFor(
            () => {
                const logoutBtn = screen.getByRole('button', {
                    name: /Sair/i,
                    hidden: true,
                });
                expect(logoutBtn).toBeInTheDocument();
            },
            { timeout: 4000 },
        );
    }, 20000);
});
