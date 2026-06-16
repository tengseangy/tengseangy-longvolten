/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Product {
  id: string;
  nameKh: string;
  nameEn: string;
  price: number;
  image: string;
  category: "beverage" | "supplement" | "liquid" | "special";
  badgeKh?: string;
  badgeEn?: string;
  shortDescKh: string;
  shortDescEn: string;
  descriptionKh: string;
  descriptionEn: string;
  benefitsKh: string[];
  benefitsEn: string[];
  ingredientsKh: string[];
  ingredientsEn: string[];
  howToUseKh: string;
  howToUseEn: string;
  packagingKh: string;
  packagingEn: string;
}

export interface TelegramConfig {
  botToken: string;
  chatId: string;
  isActive: boolean;
}

export interface OrderFormInputs {
  customerName: string;
  phoneOrTelegram: string;
  productId: string;
  productName: string;
  quantity: number;
  deliveryLocation: string;
  notes?: string;
}

export interface JoinMemberFormInputs {
  fullName: string;
  phoneOrTelegram: string;
  telegramUsername?: string;
  location: string;
  expressedInterest: string;
}
