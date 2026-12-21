SELECT setval(
    pg_get_serial_sequence('transactions', 'id'),
    (SELECT MAX(id) FROM transactions)
);
SELECT setval(
    pg_get_serial_sequence('users', 'id'),
    (SELECT MAX(id) FROM users)
);
SELECT setval(
    pg_get_serial_sequence('accounts', 'id'),
    (SELECT MAX(id) FROM accounts)
);