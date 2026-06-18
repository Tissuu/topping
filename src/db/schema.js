import { pgTable, integer, varchar, timestamp, primaryKey } from 'drizzle-orm/pg-core'

export const customers = pgTable('customers', {
    id: integer().generatedAlwaysAsIdentity().primaryKey(),
    name: varchar({ length: 50 }).notNull(),
    phone : varchar({ length: 30 })
})

export const toppings = pgTable('toppings', {
    id: integer().generatedAlwaysAsIdentity().primaryKey(),
    name: varchar({ length: 50 }).notNull(),
    price: integer().notNull()
})

export const orders = pgTable('orders', {
    id: integer().generatedAlwaysAsIdentity().primaryKey(),
    customerId: integer('customer_id').references(() => customers.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const drinks = pgTable('drinks', {
    id: integer().generatedAlwaysAsIdentity().primaryKey(),
    name: varchar({ length: 50 }).notNull(),
    price: integer().notNull()
})

export const orderItems = pgTable('order_items', {
    id: integer().generatedAlwaysAsIdentity().primaryKey(),
    orderId: integer('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
    drinkId: integer('drink_id').notNull().references(() => drinks.id, { onDelete: 'restrict' }),
    qty: integer().notNull().default(1)
})

export const orderItemToppings = pgTable('order_item_toppings', {
    orderItemId: integer('order_item_id').notNull().references(() => orderItems.id, { onDelete: 'cascade' }),
    toppingId: integer('topping_id').notNull().references(() => toppings.id, { onDelete: 'restrict' })
}, (t) => [primaryKey({columns: [t.orderItemId, t.toppingId]})])

// 123123123