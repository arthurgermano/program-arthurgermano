# Project Description: Solana Blog dApp

**Deployed Frontend URL:** [Link to the Frontend](https://sosarthurblog-5b5izti61-arthur-germanos-projects.vercel.app/)

**Solana Program ID (Devnet):** 7dgo9LvkUxu7mdP7FLmWYQzoWVQpLwvAXLjrLFjujAe9

## Project Overview

### Description
A decentralized blogging platform built on the Solana blockchain. Users can create, view, and update their own posts, which are stored permanently on-chain. The dApp also includes a tipping feature, allowing readers to send SOL directly to post authors. Each post is stored in its own account, created using a Program Derived Address (PDA), ensuring that every post has a unique and secure address on the blockchain.

### Key Features
- **Create Post:** Publish a new blog post, which is stored immutably on Solana.  
- **View Posts:** Browse a list of all posts created on the platform.  
- **Update Post:** Edit the title and content of a post you created. Only the original author can make changes.  
- **Send Tip:** Send an amount of SOL to the author of any post as a token of appreciation.  

---
  
### How to Use the dApp
1. **Connect Wallet:** Connect your Solana wallet (e.g., Phantom) to the development network (Devnet).
2. **Get Devnet SOL:** If your balance is empty, use a faucet to request test SOL.  
3. **Initialize Blog:** Click the "Initialize Blog" button once to create the global state account for the dApp.
4. **Create a Post:** Use the form to write a title and content, then click **“Publish”** to create your post on the blockchain.  
5. **View and Interact:** Browse through the list of posts. If you like one, you can click the **“Send Tip”** button to support the author.  
6. **Update Your Post:** Find a post you created and use the edit option to make changes.  


## Program Architecture
The program architecture is centered around two main account structures: `BlogState` and `PostAccount`. The program uses **Program Derived Addresses (PDAs)** extensively to manage state in a deterministic and secure way.  

---


### PDA Usage
The program uses PDAs to create unique and deterministic addresses for both the global blog state and each individual post.  

**PDAs Used:** - **Blog State PDA:** A singleton account derived from the seed `["state"]`. It stores a counter that increments with each new post, ensuring every post has a unique ID.  
- **Post PDA:** Derived from the seeds `["post", post_count]`, where `post_count` is the value from the `BlogState` at the time of creation. This guarantees a unique and predictable on-chain address for every post.

---

### Program Instructions

**Instructions Implemented:**
- **`initialize`**: Creates the global `BlogState` account, setting the `post_count` to zero and establishing the admin authority. This instruction is called only once.
- **`create_post`**: Initializes a new `PostAccount` PDA with the post data (author, title, content, timestamp). It increments the `post_count` in the `BlogState` account.
- **`update_post`**: Allows the original author of a post to change its title and content. Includes a security check (`constraint`) to ensure only the author can call this instruction.
- **`tip_post`**: Executes a Cross-Program Invocation (CPI) to Solana’s System Program to transfer SOL from the tipper’s wallet to the post author’s wallet. It also updates the `tip_amount` field on the `PostAccount`.

### Account Structure

```rust
// Conta singleton para gerenciar o estado global do blog
#[account]
pub struct BlogState {
    pub post_count: u64,
    pub authority: Pubkey,
}

// Conta para armazenar os dados de cada post individual
#[account]
pub struct PostAccount {
    pub author: Pubkey,   // A chave pública do criador do post
    pub timestamp: i64,   // O timestamp Unix de quando o post foi criado
    pub title: [u8; 50],    // O título do post (máx 50 bytes)
    pub content: [u8; 280],  // O conteúdo do post (máx 280 bytes)
    pub tip_amount: u64,  // O total de gorjetas (em lamports) recebidas
}
```

## Testing

### Test Coverage
The tests were written in **TypeScript** using the **Anchor framework**, covering all program instructions. Both **happy path** (success) and **unhappy path** (intentional failure) scenarios were implemented to ensure program robustness and security.

**Happy Path Tests:**
- **initialize:** Verifies that the global state is created correctly.

- **create_post:** Verifies that a post is successfully created and the data is stored correctly.

- **update_post:** Verifies that an author can successfully update their own post.

- **tip_post:** Verifies that a tip is successfully sent, confirming the SOL transfer and the update to the post's total tip amount.

**Unhappy Path Tests:**
- **initialize (Duplicate):** Tests that the program fails if initialize is called a second time.

- **update_post (Unauthorized):** Tests the failure when trying to update a post owned by another author.

- **create_post (Title/Content Too Long):** Tests that creating a post fails if the title or content exceeds the defined character limits.

- **tip_post (Insufficient Funds/Incorrect Author):** Tests failures for tipping with an empty wallet or providing the wrong author account.

### Running Tests
```bash
# Commands to run your tests
anchor test
```

### Additional Notes for Evaluators

This project is a practical demonstration of a full-stack decentralized application on Solana. The goal is to create a censorship-resistant blogging platform where content is permanently stored on-chain. In addition, it implements a mechanism for directly rewarding content creators through a tipping system, enabling peer-to-peer microtransactions without intermediaries.

The user experience was designed to be simple and intuitive. The main flow consists of connecting a wallet on Devnet, creating a new post via the form, and viewing the list of all posts published by any user. The key social and economic interaction is the tipping functionality, which allows any user to transfer SOL directly to the wallet of a post’s author.

From a technical perspective, the project demonstrates a robust architectural pattern for state management in Solana. Here it is being used two types of PDAs: a singleton BlogState account to manage a global counter, and individual PostAccount accounts for each post, derived from that counter. This ensures data uniqueness and organization. The tip_post instruction is a major highlight, as it implements a Cross-Program Invocation (CPI) to Solana’s System Program — a fundamental concept for modularity and interaction between programs within the ecosystem.