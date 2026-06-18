import 'dotenv/config'
import { db } from './index.js'
import { drinks, toppings, customers, orders, orderItems, orderItemToppings } from './schema.js'

// =====================================================================
// 用 Drizzle 灌種子資料（不手寫 SQL）。
// 重點：id 是「自動遞增」，重跑後不保證從 1 開始，
// 所以我們用 insert().returning() 拿回「真實的 id」，再用它去建關聯。
// 用法：npm run seed
// =====================================================================

// ---------- 原始資料（用 1-based「種子編號」描述關聯，稍後 map 成真實 id）----------

const drinkRows = [
  { name: '珍珠奶茶', category: '奶茶', price: 55 }, // 種子 #1
  { name: '珍珠奶茶(大)', category: '奶茶', price: 65 }, // #2
  { name: '珍珠奶綠', category: '奶茶', price: 60 }, // #3
  { name: '黑糖珍珠鮮奶', category: '鮮奶', price: 75 }, // #4
  { name: '珍珠紅茶', category: '純茶', price: 50 }, // #5
  { name: '紅茶', category: '純茶', price: 30 }, // #6
  { name: '綠茶', category: '純茶', price: 30 }, // #7
  { name: '烏龍奶茶', category: '奶茶', price: 55 }, // #8
  { name: '冬瓜茶', category: '純茶', price: 35 }, // #9
  { name: '冬瓜檸檬', category: '果汁', price: 50 }, // #10
  { name: '檸檬綠茶', category: '果汁', price: 45 }, // #11
  { name: '葡萄柚綠茶', category: '果汁', price: 55 }, // #12
  { name: '鮮奶茶', category: '鮮奶', price: 60 }, // #13
  { name: '抹茶拿鐵', category: '鮮奶', price: 70 }, // #14
  { name: '百香果綠茶', category: '果汁', price: 50 }, // #15
]

const toppingRows = [
  { name: '珍珠', price: 10 }, // #1
  { name: '椰果', price: 10 }, // #2
  { name: '布丁', price: 15 }, // #3
  { name: '仙草凍', price: 10 }, // #4
  { name: '蘆薈', price: 15 }, // #5
  { name: '愛玉', price: 10 }, // #6
  { name: '波霸', price: 10 }, // #7
  { name: '燕麥', price: 15 }, // #8
]

const customerRows = [
  { name: '小明', phone: '0911-111-111' }, // #1
  { name: '小華', phone: '0922-222-222' }, // #2
  { name: '阿美', phone: '0933-333-333' }, // #3
  { name: '志明', phone: '0944-444-444' }, // #4
  { name: '春嬌', phone: '0955-555-555' }, // #5
  { name: '大雄', phone: null }, // #6（沒留電話）
]

// 訂單：[種子顧客編號, 下單時間]
const orderRows = [
  [1, '2026-06-01T10:15:00'],
  [2, '2026-06-01T11:40:00'],
  [3, '2026-06-02T09:30:00'],
  [1, '2026-06-02T14:05:00'],
  [4, '2026-06-03T13:20:00'],
  [5, '2026-06-03T16:50:00'],
  [6, '2026-06-04T10:00:00'],
  [2, '2026-06-04T15:30:00'],
  [3, '2026-06-05T11:10:00'],
  [4, '2026-06-05T17:45:00'],
  [5, '2026-06-06T12:25:00'],
  [1, '2026-06-06T18:00:00'],
]

// 訂單明細：[種子訂單編號, 種子飲料編號, 數量]
const orderItemRows = [
  [1, 1, 2], [1, 6, 1], [2, 1, 1], [2, 3, 1], [3, 4, 2], [3, 1, 1],
  [4, 8, 2], [5, 1, 3], [5, 11, 1], [6, 2, 1], [6, 14, 1], [6, 1, 1],
  [7, 13, 2], [8, 3, 2], [8, 5, 1], [9, 1, 2], [9, 10, 1], [10, 4, 1],
  [10, 9, 2], [11, 8, 1], [11, 1, 1], [12, 12, 1], [12, 6, 2],
]

// 明細的加料：[種子明細編號, 種子加料編號]
const orderItemToppingRows = [
  [1, 1], [1, 3], [3, 1], [5, 1], [5, 4], [6, 1], [6, 2], [7, 2], [7, 6],
  [8, 1], [10, 1], [10, 7], [12, 1], [13, 3], [14, 2], [16, 1], [16, 3], [20, 1], [21, 1],
]

async function seed() {
  // 1. 先清乾淨（依外鍵反序：先刪「指向別人」的表）
  await db.delete(orderItemToppings)
  await db.delete(orderItems)
  await db.delete(orders)
  await db.delete(toppings)
  await db.delete(drinks)
  await db.delete(customers)

  // 2. 灌「父表」，用 returning() 拿回真實 id（順序與插入順序一致）
  const insertedDrinks = await db.insert(drinks).values(drinkRows).returning()
  const insertedToppings = await db.insert(toppings).values(toppingRows).returning()
  const insertedCustomers = await db.insert(customers).values(customerRows).returning()

  // 種子編號（1-based）→ 真實 id
  const drinkId = (seedNo) => insertedDrinks[seedNo - 1].id
  const toppingId = (seedNo) => insertedToppings[seedNo - 1].id
  const customerId = (seedNo) => insertedCustomers[seedNo - 1].id

  // 3. 灌訂單，map 顧客真實 id
  const insertedOrders = await db
    .insert(orders)
    .values(orderRows.map(([cNo, createdAt]) => ({ customerId: customerId(cNo), createdAt: new Date(createdAt) })))
    .returning()
  const orderId = (seedNo) => insertedOrders[seedNo - 1].id

  // 4. 灌明細，map 訂單與飲料真實 id
  const insertedItems = await db
    .insert(orderItems)
    .values(orderItemRows.map(([oNo, dNo, qty]) => ({ orderId: orderId(oNo), drinkId: drinkId(dNo), qty })))
    .returning()
  const itemId = (seedNo) => insertedItems[seedNo - 1].id

  // 5. 灌加料（M:N），map 明細與加料真實 id
  await db
    .insert(orderItemToppings)
    .values(orderItemToppingRows.map(([oiNo, tNo]) => ({ orderItemId: itemId(oiNo), toppingId: toppingId(tNo) })))

  console.log('🧋 種子資料灌完：')
  console.log(`   飲料 ${insertedDrinks.length}、加料 ${insertedToppings.length}、顧客 ${insertedCustomers.length}`)
  console.log(`   訂單 ${insertedOrders.length}、明細 ${insertedItems.length}、加料記錄 ${orderItemToppingRows.length}`)
  process.exit(0)
}

seed().catch((err) => {
  console.error('灌種子資料失敗：', err)
  process.exit(1)
})
